import React, { useEffect, useRef, useState } from 'react';
import {
  FileAudio,
  Flag,
  Globe,
  ListMusic,
  Mic,
  Play,
  Send,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CustomAudioMap,
  LanguageCode,
  StoryChapter,
  StoryInsightResponse,
} from '../types/story';
import type { NarrationStatus } from '../hooks/useNarrationEngine';
import { LANGUAGE_OPTIONS } from '../data/storyChapters';
import { cn } from '../utils/format';

interface TellStoryPanelProps {
  chapters: StoryChapter[];
  activeChapterIndex: number;
  language: LanguageCode;
  playbackRate: number;
  status: NarrationStatus;
  isFullDeckPlaying: boolean;
  isEnded: boolean;
  activeCueId: string | null;
  scriptOnlyNotice: string | null;
  customAudioMap: CustomAudioMap;
  geminiConfigured: boolean;
  onLanguageChange: (lang: LanguageCode) => void;
  onPlaybackRateChange: (rate: number) => void;
  onPlayChapter: (index?: number) => void;
  onPlayFullDeck: (startIndex?: number) => void;
  onStopPlayback: () => void;
  onEndStory: () => void;
  onSelectTranscriptChapter: (chapterIndex: number) => void;
  onAttachCustomAudio: (
    chapterId: string,
    lang: LanguageCode,
    fileOrBlob: Blob,
    fileName: string,
    source: 'upload' | 'recording'
  ) => void;
  onRemoveCustomAudio: (chapterId: string, lang: LanguageCode) => void;
}

const SPEED_OPTIONS = [0.9, 1.0, 1.15, 1.25];

export const TellStoryPanel: React.FC<TellStoryPanelProps> = ({
  chapters,
  activeChapterIndex,
  language,
  playbackRate,
  status,
  isFullDeckPlaying,
  isEnded,
  activeCueId,
  scriptOnlyNotice,
  customAudioMap,
  geminiConfigured,
  onLanguageChange,
  onPlaybackRateChange,
  onPlayChapter,
  onPlayFullDeck,
  onStopPlayback,
  onEndStory,
  onSelectTranscriptChapter,
  onAttachCustomAudio,
  onRemoveCustomAudio,
}) => {
  const activeChapter = chapters[activeChapterIndex];
  const [panelTab, setPanelTab] = useState<'narration' | 'brief'>('narration');
  const [showVoiceDrawer, setShowVoiceDrawer] = useState<boolean>(false);

  // Local voice recording state (Priority 1 helper)
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeCueElementRef = useRef<HTMLButtonElement | null>(null);

  // Executive Brief / Q&A state
  const [questionInput, setQuestionInput] = useState<string>('');
  const [insightLoading, setInsightLoading] = useState<boolean>(false);
  const [insightData, setInsightData] = useState<StoryInsightResponse | null>(null);

  const isBusyPlaying = status === 'playing' || status === 'loading' || status === 'reading-script';
  const currentAttachment = customAudioMap[activeChapter.id]?.[language];

  // Auto-scroll active transcript item cleanly into view
  useEffect(() => {
    if (panelTab === 'narration' && activeCueElementRef.current) {
      activeCueElementRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [activeChapterIndex, activeCueId, panelTab]);

  // Reset Q&A insight when changing chapters
  useEffect(() => {
    setInsightData(null);
    setQuestionInput('');
  }, [activeChapter.id]);

  // Clean up mic stream/recorder on unmount or chapter change
  const stopRecordingTracks = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      stopRecordingTracks();
    };
  }, []);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onAttachCustomAudio(activeChapter.id, language, file, file.name, 'upload');
    e.target.value = '';
  };

  const handleStartRecording = async () => {
    setRecorderError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecorderError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      onStopPlayback();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const targetChapterId = activeChapter.id;
      const targetChapterNum = activeChapter.number;
      const targetLang = language;

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        if (blob.size > 0) {
          const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
          onAttachCustomAudio(
            targetChapterId,
            targetLang,
            blob,
            `voice-ch${targetChapterNum}-${targetLang}.${ext}`,
            'recording'
          );
        }
        stopRecordingTracks();
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setRecorderError('Microphone permission was denied or no input device was detected.');
      stopRecordingTracks();
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopRecordingTracks();
    }
  };

  const handleAskInsight = async (overrideQuestion?: string) => {
    const q = (overrideQuestion ?? questionInput).trim();
    setInsightLoading(true);
    try {
      const res = await fetch('/api/story/insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterId: activeChapter.id,
          chapterTitle: activeChapter.title,
          headlineTakeaway: activeChapter.headlineTakeaway,
          kpis: activeChapter.kpis,
          sqlQuery: activeChapter.sqlAudit.query,
          slideNotes: activeChapter.slideNotes,
          question: q,
          lang: language,
        }),
      });
      if (res.ok) {
        const payload = (await res.json()) as StoryInsightResponse;
        setInsightData(payload);
      }
    } finally {
      setInsightLoading(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <aside
      aria-label="Tell Story Narration Panel"
      className="flex h-full flex-col bg-canvas-panel border-l border-canvas-border"
    >
      {/* Top Panel Header (English UI strictly preserved) */}
      <div className="border-b border-canvas-border px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-700 border border-brand-200/70">
                CHAPTER {activeChapter.number} / 07
              </span>
              <span className="text-xs font-medium text-ink-500">Story Narration</span>
            </div>
            <h2 className="mt-1.5 truncate text-base font-semibold tracking-tight text-ink-900">
              {activeChapter.shortTitle}
            </h2>
          </div>

          {isBusyPlaying && (
            <div className="flex items-end gap-0.5 h-4 px-2 py-1 rounded-md bg-brand-50 border border-brand-100" aria-hidden="true">
              <span className="voice-wave-bar w-0.5 h-3 bg-brand-600 rounded-full" style={{ animationDelay: '0ms' }} />
              <span className="voice-wave-bar w-0.5 h-4 bg-brand-600 rounded-full" style={{ animationDelay: '160ms' }} />
              <span className="voice-wave-bar w-0.5 h-2.5 bg-brand-600 rounded-full" style={{ animationDelay: '320ms' }} />
            </div>
          )}
        </div>

        {/* Narration Language Selector (scoped strictly to narration script & audio) */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
            <Globe className="h-3.5 w-3.5 text-ink-400" />
            <span>Narration Language</span>
          </div>

          <div className="inline-flex rounded-lg bg-canvas-subtle p-0.5 border border-canvas-border">
            {LANGUAGE_OPTIONS.map((opt) => {
              const selected = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onLanguageChange(opt.code)}
                  title={`${opt.label} — ${opt.regionNote}`}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    selected
                      ? 'bg-white text-brand-700 shadow-sm border border-canvas-border/80'
                      : 'text-ink-500 hover:text-ink-900'
                  )}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback Controls — strictly NO Next/Previous Chapter buttons */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onPlayChapter(activeChapterIndex)}
            disabled={isRecording}
            className="btn-primary-brand inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-all"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Play Chapter</span>
          </button>

          <button
            type="button"
            onClick={() => onPlayFullDeck(0)}
            disabled={isRecording}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
              isFullDeckPlaying
                ? 'border-brand-300 bg-brand-50 text-brand-700'
                : 'border-canvas-border bg-white text-ink-700 hover:bg-canvas-subtle'
            )}
          >
            <ListMusic className="h-3.5 w-3.5" />
            <span>
              {isFullDeckPlaying
                ? 'Playing Full Deck…'
                : isEnded
                  ? 'Restart Story'
                  : 'Play Full Deck'}
            </span>
          </button>

          <button
            type="button"
            onClick={onStopPlayback}
            disabled={!isBusyPlaying}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
              isBusyPlaying
                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'border-canvas-border bg-canvas-subtle text-ink-400 cursor-not-allowed'
            )}
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop</span>
          </button>

          <button
            type="button"
            onClick={onEndStory}
            disabled={isRecording}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
              isEnded
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-canvas-border bg-white text-ink-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
            )}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>End Story</span>
          </button>

          <div className="ml-auto flex items-center gap-1">
            <label htmlFor="narration-speed" className="sr-only">
              Playback Speed
            </label>
            <select
              id="narration-speed"
              value={playbackRate}
              onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
              className="rounded-lg border border-canvas-border bg-white px-2 py-1.5 text-xs font-medium text-ink-700 focus:border-brand-500 focus:outline-none"
            >
              {SPEED_OPTIONS.map((rate) => (
                <option key={rate} value={rate}>
                  {rate}x
                </option>
              ))}
            </select>
          </div>
        </div>

        {isEnded && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
            <span>
              Story ended at Chapter {activeChapter.number}. Restart to begin fresh from Chapter 01.
            </span>
            <button
              type="button"
              onClick={() => onPlayFullDeck(0)}
              className="shrink-0 font-semibold text-brand-700 hover:text-brand-800 underline underline-offset-2"
            >
              Restart Story
            </button>
          </div>
        )}

        {/* Sub-tabs inside TellStoryPanel */}
        <div className="mt-4 flex items-center justify-between border-t border-canvas-border/70 pt-3">
          <div className="flex items-center gap-1 rounded-lg bg-canvas-subtle p-0.5">
            <button
              type="button"
              onClick={() => setPanelTab('narration')}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                panelTab === 'narration'
                  ? 'bg-white text-ink-900 shadow-sm'
                  : 'text-ink-500 hover:text-ink-800'
              )}
            >
              Script & Transcript
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('brief')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors',
                panelTab === 'brief'
                  ? 'bg-white text-ink-900 shadow-sm'
                  : 'text-ink-500 hover:text-ink-800'
              )}
            >
              <Sparkles className="h-3 w-3 text-brand-600" />
              <span>Executive Q&A</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowVoiceDrawer((prev) => !prev)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors',
              showVoiceDrawer || currentAttachment
                ? 'border-brand-200 bg-brand-50 text-brand-700'
                : 'border-canvas-border bg-white text-ink-600 hover:bg-canvas-subtle'
            )}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>{currentAttachment ? 'Custom Voice Attached' : 'Attach Your Voice'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Priority 1 Personal Voice Upload / Recorder Helper */}
      {showVoiceDrawer && (
        <div className="border-b border-canvas-border bg-canvas-subtle/70 px-5 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-ink-900">
                Custom Chapter Audio ({activeChapter.number} · {language})
              </p>
              <p className="text-[11px] text-ink-500">
                Attach a local MP3/WAV/WebM file or record your own narration for this chapter.
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isRecording}
              className="inline-flex items-center gap-1.5 rounded-md border border-canvas-border bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5 text-ink-500" />
              <span>Choose Audio File</span>
            </button>

            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartRecording}
                className="inline-flex items-center gap-1.5 rounded-md border border-canvas-border bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                <Mic className="h-3.5 w-3.5 text-rose-500" />
                <span>Record Voice Clip</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>Stop Recording ({formatTimer(recordingSeconds)})</span>
              </button>
            )}
          </div>

          {currentAttachment && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-brand-200 bg-white px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <FileAudio className="h-4 w-4 shrink-0 text-brand-600" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink-900">
                    {currentAttachment.fileName}
                  </p>
                  <p className="text-[11px] text-ink-500">
                    {currentAttachment.source === 'recording' ? 'Recorded locally' : 'Uploaded file'} ·{' '}
                    {currentAttachment.createdAt}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRemoveCustomAudio(activeChapter.id, language)}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            </div>
          )}

          {recorderError && (
            <p className="mt-2 text-[11px] font-medium text-rose-600">{recorderError}</p>
          )}
        </div>
      )}

      {/* Main Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {panelTab === 'narration' ? (
          <div className="space-y-5">
            {/* Active Chapter Localized Narration Script */}
            <section aria-label="Narration Script">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                  Narration Script
                </h3>
                <span className="text-[11px] font-medium text-ink-400">
                  {LANGUAGE_OPTIONS.find((l) => l.code === language)?.nativeName}
                </span>
              </div>

              {scriptOnlyNotice && (
                <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
                  {scriptOnlyNotice}
                </div>
              )}

              <div className="mt-2 rounded-xl border border-canvas-border bg-canvas-subtle/50 p-4">
                <p className="font-serif text-[15px] leading-relaxed text-ink-900">
                  {activeChapter.scripts[language]}
                </p>
              </div>
            </section>

            {/* Full-Deck Interactive Transcript (clicking any item switches chapter cleanly) */}
            <section aria-label="Interactive Transcript">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                  Deck Transcript
                </h3>
                <span className="text-[11px] text-ink-400">
                  Click any item to jump to chapter
                </span>
              </div>

              <div className="mt-2.5 space-y-2">
                {chapters.map((chapter) => {
                  const isCurrentChapter = chapter.index === activeChapterIndex;
                  return (
                    <div
                      key={chapter.id}
                      className={cn(
                        'rounded-xl border transition-colors',
                        isCurrentChapter
                          ? 'border-brand-200 bg-brand-50/35'
                          : 'border-canvas-border bg-white hover:border-slate-300'
                      )}
                    >
                      <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between">
                        <span
                          className={cn(
                            'font-mono text-[11px] font-semibold',
                            isCurrentChapter ? 'text-brand-700' : 'text-ink-400'
                          )}
                        >
                          {chapter.number} · {chapter.shortTitle}
                        </span>
                        {isCurrentChapter && (
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-brand-600">
                            Active
                          </span>
                        )}
                      </div>

                      <div className="px-2 pb-2 space-y-1">
                        {chapter.cues.map((cue) => {
                          const isCurrentCue = isCurrentChapter && activeCueId === cue.id;
                          return (
                            <button
                              key={cue.id}
                              ref={isCurrentCue ? activeCueElementRef : undefined}
                              type="button"
                              onClick={() => onSelectTranscriptChapter(chapter.index)}
                              className={cn(
                                'w-full rounded-lg px-2.5 py-2 text-left transition-colors',
                                isCurrentCue
                                  ? 'bg-white shadow-sm ring-1 ring-brand-200'
                                  : 'hover:bg-canvas-subtle/80'
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={cn(
                                    'text-xs font-semibold',
                                    isCurrentCue ? 'text-brand-700' : 'text-ink-800'
                                  )}
                                >
                                  {cue.heading}
                                </span>
                                <span className="font-mono text-[10px] text-ink-400">
                                  ~{cue.durationHintSec}s
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs leading-relaxed text-ink-600">
                                {cue.textByLang[language]}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          /* Executive Q&A Tab (Gemini when configured, safe offline fallback otherwise) */
          <div className="space-y-4">
            <div className="rounded-xl border border-canvas-border bg-canvas-subtle/60 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-900">
                  Grounded Chapter Brief
                </span>
                <span className="text-[11px] font-medium text-ink-500">
                  {geminiConfigured ? 'AI Synthesis Ready' : 'Offline Verified Mode'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-600">
                Ask a board or stakeholder question about Chapter {activeChapter.number}. Responses
                stay grounded in the verified SQL metrics on the left.
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {[
                  'Summarize the core risk in 2 sentences',
                  'What action should leadership approve first?',
                  activeChapter.slideNotes.boardQuestion.replace(/^Expected board question:\s*/i, ''),
                ].map((promptText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQuestionInput(promptText);
                      void handleAskInsight(promptText);
                    }}
                    className="rounded-full border border-canvas-border bg-white px-2.5 py-1 text-[11px] font-medium text-ink-700 hover:border-brand-300 hover:text-brand-700"
                  >
                    {promptText}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskInsight();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder={`Ask about ${activeChapter.shortTitle}…`}
                className="flex-1 rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={insightLoading}
                className="btn-primary-brand inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{insightLoading ? 'Analyzing…' : 'Ask'}</span>
              </button>
            </form>

            {insightData ? (
              <div className="rounded-xl border border-brand-200 bg-white p-4 shadow-card space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-brand-700">
                    Analyst Response
                  </span>
                  <span className="font-mono text-[10px] text-ink-400">
                    {insightData.mode === 'gemini' ? 'Gemini Grounded' : 'Offline Grounded'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-ink-800">{insightData.answer}</p>
                <ul className="space-y-1.5 border-t border-canvas-border pt-2.5">
                  {insightData.bulletPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-ink-600">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-canvas-border p-4 text-center">
                <p className="text-xs text-ink-500">
                  Select a prompt chip above or ask your own question to generate a chapter-grounded
                  executive brief.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
