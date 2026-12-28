import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CustomAudioAttachment,
  CustomAudioMap,
  LanguageCode,
  StoryChapter,
  TtsApiResponse,
} from '../types/story';

export type NarrationStatus = 'idle' | 'loading' | 'playing' | 'reading-script';

interface UseNarrationEngineOptions {
  chapters: StoryChapter[];
  activeChapterIndex: number;
  onChapterChange: (index: number) => void;
}

export interface UseNarrationEngineResult {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  playbackRate: number;
  setPlaybackRate: (rate: number) => void;
  status: NarrationStatus;
  isFullDeckPlaying: boolean;
  isEnded: boolean;
  activeCueId: string | null;
  scriptOnlyNotice: string | null;
  customAudioMap: CustomAudioMap;
  attachCustomAudio: (
    chapterId: string,
    lang: LanguageCode,
    fileOrBlob: Blob,
    fileName: string,
    source: 'upload' | 'recording'
  ) => void;
  removeCustomAudio: (chapterId: string, lang: LanguageCode) => void;
  clearAllCustomAudio: () => void;
  playChapter: (chapterIndex?: number) => void;
  playFullDeck: (startIndex?: number) => void;
  stopPlayback: () => void;
  endStory: () => void;
  selectChapterByUser: (index: number, autoPlayChapter?: boolean) => void;
}

const FEMALE_VOICE_HINTS =
  /heera|veena|neerja|shruti|swara|pallavi|kalpana|priya|kavya|kanya|aria|jenny|zira|samantha|victoria|ava|allison|serena|susan|hazel|libby|sonia|natasha|female/i;
const MALE_VOICE_HINTS =
  /\b(ravi|prabhat|valluvar|david|mark|daniel|guy|ryan|george|richard|james|male)\b/i;

function splitIntoSpeechChunks(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const rawSentences = normalized.match(/[^.!?।]+[.!?।]*/g) ?? [normalized];
  const chunks: string[] = [];
  let buffer = '';

  for (const sentence of rawSentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;
    if (buffer.length + trimmed.length + 1 <= 210) {
      buffer = buffer ? `${buffer} ${trimmed}` : trimmed;
    } else {
      if (buffer) chunks.push(buffer);
      buffer = trimmed;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function selectConsistentVoice(
  voices: SpeechSynthesisVoice[],
  lang: LanguageCode
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const targetLower = lang.toLowerCase();
  const baseLang = targetLower.split('-')[0];

  // Strict regional isolation for Tamil & Telugu: never fall back to English
  let candidates = voices.filter((v) => {
    const vLang = v.lang.toLowerCase().replace('_', '-');
    if (baseLang === 'ta' || baseLang === 'te') {
      return vLang === targetLower || vLang === baseLang || vLang.startsWith(`${baseLang}-`);
    }
    return vLang === targetLower || vLang.startsWith(`${baseLang}-`) || vLang === baseLang;
  });

  if (candidates.length === 0) {
    return null;
  }

  // For English, strictly prefer the requested locale (en-IN vs en-US) when available
  if (baseLang === 'en') {
    const exactLocaleMatches = candidates.filter(
      (v) => v.lang.toLowerCase().replace('_', '-') === targetLower
    );
    if (exactLocaleMatches.length > 0) {
      candidates = exactLocaleMatches;
    }
  }

  const scored = candidates.map((voice) => {
    let score = 0;
    const vLang = voice.lang.toLowerCase().replace('_', '-');
    if (vLang === targetLower) score += 100;
    if (voice.localService) score += 45;
    if (FEMALE_VOICE_HINTS.test(voice.name)) score += 35;
    if (MALE_VOICE_HINTS.test(voice.name)) score -= 20;
    if (/natural|neural|online/i.test(voice.name)) score += 10;
    return { voice, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.voice.name.localeCompare(b.voice.name);
  });

  return scored[0]?.voice ?? null;
}

export function useNarrationEngine({
  chapters,
  activeChapterIndex,
  onChapterChange,
}: UseNarrationEngineOptions): UseNarrationEngineResult {
  const [language, setLanguageState] = useState<LanguageCode>('en-IN');
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [status, setStatus] = useState<NarrationStatus>('idle');
  const [isFullDeckPlaying, setIsFullDeckPlaying] = useState<boolean>(false);
  const [isEnded, setIsEnded] = useState<boolean>(false);
  const [activeCueId, setActiveCueId] = useState<string | null>(null);
  const [scriptOnlyNotice, setScriptOnlyNotice] = useState<string | null>(null);
  const [customAudioMap, setCustomAudioMap] = useState<CustomAudioMap>({});

  // Single cancellation model: runIdRef + sessionIdRef + stoppedRef
  const runIdRef = useRef<number>(0);
  const sessionIdRef = useRef<number>(0);
  const stoppedRef = useRef<boolean>(true);

  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const transientBlobUrlRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timersRef = useRef<Set<number>>(new Set());
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lockedVoiceByLangRef = useRef<Partial<Record<LanguageCode, SpeechSynthesisVoice>>>({});
  const customAudioMapRef = useRef<CustomAudioMap>({});
  const playbackRateRef = useRef<number>(1.0);

  customAudioMapRef.current = customAudioMap;
  playbackRateRef.current = playbackRate;

  const scheduleTimer = useCallback((fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  const waitCancellable = useCallback(
    (ms: number, expectedRunId: number): Promise<boolean> => {
      return new Promise((resolve) => {
        scheduleTimer(() => {
          resolve(runIdRef.current === expectedRunId && !stoppedRef.current);
        }, ms);
      });
    },
    [scheduleTimer]
  );

  const cancelPriorPlayback = useCallback((resetSession: boolean) => {
    runIdRef.current += 1;

    if (resetSession) {
      sessionIdRef.current += 1;
      stoppedRef.current = true;
      setIsFullDeckPlaying(false);
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    timersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    timersRef.current.clear();

    if (activeAudioRef.current) {
      const audio = activeAudioRef.current;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      activeAudioRef.current = null;
    }

    if (transientBlobUrlRef.current) {
      URL.revokeObjectURL(transientBlobUrlRef.current);
      transientBlobUrlRef.current = null;
    }

    if (activeUtteranceRef.current) {
      activeUtteranceRef.current.onend = null;
      activeUtteranceRef.current.onerror = null;
      activeUtteranceRef.current.onboundary = null;
      activeUtteranceRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Pre-warm and lock one consistent voice per language when browser voices load
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const syncVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return;
      (['en-IN', 'en-US', 'ta-IN', 'te-IN'] as LanguageCode[]).forEach((langCode) => {
        if (!lockedVoiceByLangRef.current[langCode]) {
          const picked = selectConsistentVoice(voices, langCode);
          if (picked) {
            lockedVoiceByLangRef.current[langCode] = picked;
          }
        }
      });
    };

    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
    };
  }, []);

  // Cleanup everything on unmount (including user-attached blob URLs)
  useEffect(() => {
    return () => {
      cancelPriorPlayback(true);
      Object.values(customAudioMapRef.current).forEach((byLang) => {
        if (!byLang) return;
        Object.values(byLang).forEach((attachment) => {
          if (attachment?.url.startsWith('blob:')) {
            URL.revokeObjectURL(attachment.url);
          }
        });
      });
    };
  }, [cancelPriorPlayback]);

  // Note: useEffect([activeChapterIndex]) NEVER kills an active Play Full Deck loop.
  // It only resets cue highlighting when idle or transitioning chapters cleanly.
  useEffect(() => {
    const ch = chapters[activeChapterIndex];
    if (ch && ch.cues.length > 0) {
      setActiveCueId(ch.cues[0].id);
    } else {
      setActiveCueId(null);
    }
  }, [activeChapterIndex, chapters]);

  const getLockedVoice = useCallback((lang: LanguageCode): SpeechSynthesisVoice | null => {
    if (lockedVoiceByLangRef.current[lang]) {
      return lockedVoiceByLangRef.current[lang] ?? null;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) return null;
    const picked = selectConsistentVoice(voices, lang);
    if (picked) {
      lockedVoiceByLangRef.current[lang] = picked;
    }
    return picked;
  }, []);

  const playHtmlAudio = useCallback(
    (url: string, myRunId: number, revokeWhenDone: boolean): Promise<'completed' | 'failed' | 'cancelled'> => {
      return new Promise((resolve) => {
        if (runIdRef.current !== myRunId || stoppedRef.current) {
          if (revokeWhenDone && transientBlobUrlRef.current === url) {
            URL.revokeObjectURL(url);
            transientBlobUrlRef.current = null;
          }
          resolve('cancelled');
          return;
        }

        const audio = new Audio(url);
        audio.playbackRate = playbackRateRef.current;
        activeAudioRef.current = audio;

        const finish = (outcome: 'completed' | 'failed' | 'cancelled') => {
          audio.onended = null;
          audio.onerror = null;
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          if (revokeWhenDone && transientBlobUrlRef.current === url) {
            URL.revokeObjectURL(url);
            transientBlobUrlRef.current = null;
          }
          resolve(outcome);
        };

        audio.onended = () => {
          if (runIdRef.current !== myRunId || stoppedRef.current) {
            finish('cancelled');
          } else {
            finish('completed');
          }
        };

        audio.onerror = () => {
          finish('failed');
        };

        setStatus('playing');
        audio.play().catch(() => {
          finish('failed');
        });
      });
    },
    []
  );

  const checkStaticAudioAvailable = useCallback(
    async (url: string, signal: AbortSignal): Promise<boolean> => {
      if (url.startsWith('blob:') || url.startsWith('data:')) {
        return true;
      }
      if (url.startsWith('/audio/')) {
        try {
          const manifestRes = await fetch('/api/audio/manifest', { signal });
          if (manifestRes.ok) {
            const manifest = (await manifestRes.json()) as { files?: string[] };
            if (Array.isArray(manifest.files)) {
              return manifest.files.includes(url);
            }
          }
        } catch {
          return false;
        }
      }
      try {
        const res = await fetch(url, { method: 'HEAD', signal });
        if (!res.ok) return false;
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('text/html') || contentType.includes('application/json')) {
          return false;
        }
        return (
          contentType.startsWith('audio/') ||
          contentType.includes('ogg') ||
          contentType.includes('webm') ||
          contentType.includes('octet-stream')
        );
      } catch {
        return false;
      }
    },
    []
  );

  const playChapterOnce = useCallback(
    async (chapter: StoryChapter, lang: LanguageCode): Promise<'completed' | 'cancelled'> => {
      cancelPriorPlayback(false);
      const myRunId = runIdRef.current;

      if (stoppedRef.current) {
        return 'cancelled';
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStatus('loading');
      setScriptOnlyNotice(null);

      if (chapter.cues[0]) {
        setActiveCueId(chapter.cues[0].id);
      }

      // Priority 1: User's own voice (customAudioByLang[lang] -> chapter.customAudioByLang[lang] -> chapter.customAudioUrl)
      const runtimeCustom = customAudioMapRef.current[chapter.id]?.[lang]?.url;
      const staticLangCustom = chapter.customAudioByLang?.[lang];
      const staticDefaultCustom = chapter.customAudioUrl;
      const priorityOneCandidates = [runtimeCustom, staticLangCustom, staticDefaultCustom].filter(
        (u): u is string => Boolean(u && u.trim())
      );

      for (const candidateUrl of priorityOneCandidates) {
        if (runIdRef.current !== myRunId || stoppedRef.current) return 'cancelled';
        const available = await checkStaticAudioAvailable(candidateUrl, controller.signal);
        if (runIdRef.current !== myRunId || stoppedRef.current) return 'cancelled';
        if (available) {
          const audioResult = await playHtmlAudio(candidateUrl, myRunId, false);
          if (audioResult === 'cancelled' || runIdRef.current !== myRunId || stoppedRef.current) {
            return 'cancelled';
          }
          if (audioResult === 'completed') {
            return 'completed';
          }
        }
      }

      // Priority 2: Backend /api/story/tts cached audio
      try {
        const ttsRes = await fetch('/api/story/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            chapterId: chapter.id,
            chapterNumber: chapter.number,
            lang,
            text: chapter.scripts[lang],
          }),
        });

        if (runIdRef.current !== myRunId || stoppedRef.current) {
          return 'cancelled';
        }

        if (ttsRes.ok) {
          const data = (await ttsRes.json()) as TtsApiResponse;
          if (data.available && data.audioBase64) {
            const blob = base64ToBlob(data.audioBase64, data.mimeType || 'audio/wav');
            const blobUrl = URL.createObjectURL(blob);
            transientBlobUrlRef.current = blobUrl;

            const audioResult = await playHtmlAudio(blobUrl, myRunId, true);
            if (audioResult === 'cancelled' || runIdRef.current !== myRunId || stoppedRef.current) {
              return 'cancelled';
            }
            if (audioResult === 'completed') {
              return 'completed';
            }
          }
        }
      } catch {
        if (runIdRef.current !== myRunId || stoppedRef.current) {
          return 'cancelled';
        }
      }

      // Priority 3: Browser Web Speech API locked to ONE consistent voice per language session
      const lockedVoice = getLockedVoice(lang);

      // Never fall back to an English voice for ta-IN or te-IN if no native regional voice exists
      if (!lockedVoice) {
        if (lang === 'ta-IN' || lang === 'te-IN') {
          const langTitle = lang === 'ta-IN' ? 'Tamil (ta-IN)' : 'Telugu (te-IN)';
          setScriptOnlyNotice(
            `No native ${langTitle} system voice is installed in this browser. Showing localized script below — or attach your own voice clip above.`
          );
        } else {
          setScriptOnlyNotice(
            'Browser speech synthesis is unavailable here. Showing synchronized script below.'
          );
        }

        setStatus('reading-script');
        // Pace smoothly through cues via cancellable timers without speaking wrong-language audio
        for (const cue of chapter.cues) {
          if (runIdRef.current !== myRunId || stoppedRef.current) return 'cancelled';
          setActiveCueId(cue.id);
          const cueMs = Math.max(2200, Math.round((cue.durationHintSec * 1000) / Math.max(playbackRateRef.current, 0.75) * 0.65));
          const ok = await waitCancellable(cueMs, myRunId);
          if (!ok) return 'cancelled';
        }
        return 'completed';
      }

      const chunks = splitIntoSpeechChunks(chapter.scripts[lang]);
      setStatus('playing');

      for (let idx = 0; idx < chunks.length; idx++) {
        if (runIdRef.current !== myRunId || stoppedRef.current) {
          return 'cancelled';
        }

        const cueIdx = Math.min(idx, Math.max(chapter.cues.length - 1, 0));
        if (chapter.cues[cueIdx]) {
          setActiveCueId(chapter.cues[cueIdx].id);
        }

        const chunkText = chunks[idx];
        const spoken = await new Promise<'completed' | 'failed' | 'cancelled'>((resolve) => {
          if (runIdRef.current !== myRunId || stoppedRef.current) {
            resolve('cancelled');
            return;
          }

          const utterance = new SpeechSynthesisUtterance(chunkText);
          utterance.voice = lockedVoice;
          utterance.lang = lockedVoice.lang;
          utterance.rate = playbackRateRef.current;
          utterance.pitch = 1.0;
          activeUtteranceRef.current = utterance;

          utterance.onend = () => {
            if (activeUtteranceRef.current === utterance) {
              activeUtteranceRef.current = null;
            }
            if (runIdRef.current !== myRunId || stoppedRef.current) {
              resolve('cancelled');
            } else {
              resolve('completed');
            }
          };

          utterance.onerror = () => {
            if (activeUtteranceRef.current === utterance) {
              activeUtteranceRef.current = null;
            }
            resolve(runIdRef.current !== myRunId || stoppedRef.current ? 'cancelled' : 'failed');
          };

          window.speechSynthesis.speak(utterance);
        });

        if (spoken === 'cancelled' || runIdRef.current !== myRunId || stoppedRef.current) {
          return 'cancelled';
        }

        if (spoken === 'failed') {
          // Audio device/speech engine blocked in browser: pace cleanly through localized script cues
          setStatus('reading-script');
          for (const cue of chapter.cues) {
            if (runIdRef.current !== myRunId || stoppedRef.current) return 'cancelled';
            setActiveCueId(cue.id);
            const cueMs = Math.max(
              2200,
              Math.round(((cue.durationHintSec * 1000) / Math.max(playbackRateRef.current, 0.75)) * 0.65)
            );
            const ok = await waitCancellable(cueMs, myRunId);
            if (!ok) return 'cancelled';
          }
          return 'completed';
        }
      }

      return 'completed';
    },
    [
      cancelPriorPlayback,
      checkStaticAudioAvailable,
      getLockedVoice,
      playHtmlAudio,
      waitCancellable,
    ]
  );

  const stopPlayback = useCallback(() => {
    cancelPriorPlayback(true);
    setStatus('idle');
  }, [cancelPriorPlayback]);

  const endStory = useCallback(() => {
    cancelPriorPlayback(true);
    setStatus('idle');
    setScriptOnlyNotice(null);
    setIsEnded(true);
  }, [cancelPriorPlayback]);

  const playChapter = useCallback(
    (targetIndex?: number) => {
      const idx = typeof targetIndex === 'number' ? targetIndex : activeChapterIndex;
      const chapter = chapters[idx];
      if (!chapter) return;

      cancelPriorPlayback(true);
      stoppedRef.current = false;
      setIsFullDeckPlaying(false);
      setIsEnded(false);

      if (idx !== activeChapterIndex) {
        onChapterChange(idx);
      }

      void (async () => {
        const result = await playChapterOnce(chapter, language);
        if (result === 'completed' && !stoppedRef.current) {
          stoppedRef.current = true;
          setStatus('idle');
        }
      })();
    },
    [activeChapterIndex, cancelPriorPlayback, chapters, language, onChapterChange, playChapterOnce]
  );

  const playFullDeck = useCallback(
    (startIndex = 0) => {
      if (chapters.length === 0) return;

      cancelPriorPlayback(true);
      const mySessionId = sessionIdRef.current;
      stoppedRef.current = false;
      setIsEnded(false);
      setIsFullDeckPlaying(true);

      void (async () => {
        for (let i = startIndex; i < chapters.length; i++) {
          if (stoppedRef.current || sessionIdRef.current !== mySessionId) {
            break;
          }

          onChapterChange(i);
          const result = await playChapterOnce(chapters[i], language);

          if (result === 'cancelled' || stoppedRef.current || sessionIdRef.current !== mySessionId) {
            break;
          }

          // Natural brief pause between chapters before auto-advancing
          if (i < chapters.length - 1) {
            const gapRunId = runIdRef.current;
            const canAdvance = await waitCancellable(500, gapRunId);
            if (!canAdvance || stoppedRef.current || sessionIdRef.current !== mySessionId) {
              break;
            }
          }
        }

        if (sessionIdRef.current === mySessionId) {
          stoppedRef.current = true;
          setIsFullDeckPlaying(false);
          setStatus('idle');
        }
      })();
    },
    [cancelPriorPlayback, chapters, language, onChapterChange, playChapterOnce, waitCancellable]
  );

  const setLanguage = useCallback(
    (nextLang: LanguageCode) => {
      if (nextLang === language) return;
      // Always cancel/revoke prior audio, blob URLs, AbortControllers, timers, and speechSynthesis
      cancelPriorPlayback(true);
      setStatus('idle');
      setScriptOnlyNotice(null);
      setIsEnded(false);
      setLanguageState(nextLang);
    },
    [cancelPriorPlayback, language]
  );

  const selectChapterByUser = useCallback(
    (index: number, autoPlayChapter = false) => {
      if (index < 0 || index >= chapters.length) return;
      if (autoPlayChapter) {
        playChapter(index);
        return;
      }
      cancelPriorPlayback(true);
      setStatus('idle');
      setScriptOnlyNotice(null);
      setIsEnded(false);
      onChapterChange(index);
    },
    [cancelPriorPlayback, chapters.length, onChapterChange, playChapter]
  );

  const attachCustomAudio = useCallback(
    (
      chapterId: string,
      lang: LanguageCode,
      fileOrBlob: Blob,
      fileName: string,
      source: 'upload' | 'recording'
    ) => {
      cancelPriorPlayback(true);
      setStatus('idle');

      const nextUrl = URL.createObjectURL(fileOrBlob);
      const attachment: CustomAudioAttachment = {
        url: nextUrl,
        fileName,
        source,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setCustomAudioMap((prev) => {
        const existingUrl = prev[chapterId]?.[lang]?.url;
        if (existingUrl && existingUrl.startsWith('blob:')) {
          URL.revokeObjectURL(existingUrl);
        }
        return {
          ...prev,
          [chapterId]: {
            ...(prev[chapterId] ?? {}),
            [lang]: attachment,
          },
        };
      });
    },
    [cancelPriorPlayback]
  );

  const removeCustomAudio = useCallback(
    (chapterId: string, lang: LanguageCode) => {
      cancelPriorPlayback(true);
      setStatus('idle');

      setCustomAudioMap((prev) => {
        const chapterMap = prev[chapterId];
        const existingUrl = chapterMap?.[lang]?.url;
        if (existingUrl && existingUrl.startsWith('blob:')) {
          URL.revokeObjectURL(existingUrl);
        }
        if (!chapterMap) return prev;
        const nextChapterMap = { ...chapterMap };
        delete nextChapterMap[lang];
        return {
          ...prev,
          [chapterId]: nextChapterMap,
        };
      });
    },
    [cancelPriorPlayback]
  );

  const clearAllCustomAudio = useCallback(() => {
    cancelPriorPlayback(true);
    setStatus('idle');
    setScriptOnlyNotice(null);
    setIsEnded(false);
    setCustomAudioMap((prev) => {
      Object.values(prev).forEach((byLang) => {
        if (!byLang) return;
        Object.values(byLang).forEach((attachment) => {
          if (attachment?.url.startsWith('blob:')) {
            URL.revokeObjectURL(attachment.url);
          }
        });
      });
      return {};
    });
  }, [cancelPriorPlayback]);

  return {
    language,
    setLanguage,
    playbackRate,
    setPlaybackRate,
    status,
    isFullDeckPlaying,
    isEnded,
    activeCueId,
    scriptOnlyNotice,
    customAudioMap,
    attachCustomAudio,
    removeCustomAudio,
    clearAllCustomAudio,
    playChapter,
    playFullDeck,
    stopPlayback,
    endStory,
    selectChapterByUser,
  };
}
