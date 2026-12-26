import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const ROOT_DIR = import.meta.dirname;
const PUBLIC_AUDIO_DIR = path.resolve(ROOT_DIR, 'public', 'audio');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const DIST_AUDIO_DIR = path.resolve(DIST_DIR, 'audio');
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const PORT = Number(process.env.PORT || 3050);

const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_TEXT_MODEL = (process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash').trim();
const GEMINI_TTS_MODEL = (process.env.GEMINI_TTS_MODEL || '').trim();
const AUTH_REQUIRED = process.env.AUTH_REQUIRED === 'true' && Boolean((process.env.AUTH_ACCESS_CODE || '').trim());
const AUTH_ACCESS_CODE = (process.env.AUTH_ACCESS_CODE || '').trim();

const aiClient = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

interface CachedTtsEntry {
  audioBase64: string;
  mimeType: string;
}

const ttsCache = new Map<string, CachedTtsEntry>();
const MAX_TTS_CACHE_SIZE = 80;

function setBoundedTtsCache(key: string, entry: CachedTtsEntry): void {
  if (ttsCache.size >= MAX_TTS_CACHE_SIZE) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, entry);
}

function hashText(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 16);
}

function parseSampleRate(mimeType: string): number {
  const match = /rate=(\d+)/i.exec(mimeType);
  return match ? Number(match[1]) : 24000;
}

function pcm16ToWavBase64(pcmBase64: string, sampleRate = 24000): string {
  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]).toString('base64');
}

function resolveSafeAudioFile(requestPath: string): string | null {
  const cleanRel = requestPath.replace(/^\/+/, '');
  if (!cleanRel || cleanRel.includes('..')) {
    return null;
  }

  const candidates = [
    path.resolve(PUBLIC_AUDIO_DIR, cleanRel),
    path.resolve(DIST_AUDIO_DIR, cleanRel),
  ];

  for (const candidate of candidates) {
    const insidePublic = candidate.startsWith(PUBLIC_AUDIO_DIR + path.sep);
    const insideDist = candidate.startsWith(DIST_AUDIO_DIR + path.sep);
    if ((insidePublic || insideDist) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function buildOfflineInsight(payload: {
  chapterId?: string;
  chapterTitle?: string;
  headlineTakeaway?: string;
  kpis?: Array<{ label: string; value: string; delta: string }>;
  slideNotes?: { talkingPoint?: string; boardQuestion?: string };
  question?: string;
  lang?: string;
}) {
  const kpiStrings = (payload.kpis || [])
    .slice(0, 3)
    .map((k) => `${k.label}: ${k.value} (${k.delta})`);

  const q = (payload.question || '').trim();
  const baseAnswer = q
    ? `Grounded answer for "${q}": ${payload.headlineTakeaway || ''} ${payload.slideNotes?.talkingPoint || ''}`.trim()
    : `${payload.headlineTakeaway || 'Chapter metrics reconciled against FY 2025 ledger.'} ${payload.slideNotes?.talkingPoint || ''}`.trim();

  const bullets = [
    payload.slideNotes?.talkingPoint || 'Evidence metrics reconciled against warehouse.orders_fy25.',
    payload.slideNotes?.boardQuestion || 'Review KPI deltas and SQL audit tab for row-level verification.',
    ...kpiStrings,
  ].filter(Boolean);

  return {
    mode: 'offline-fallback' as const,
    chapterId: payload.chapterId || 'unknown',
    answer: baseAnswer,
    bulletPoints: bullets.slice(0, 4),
    groundedMetrics: kpiStrings,
  };
}

function listAvailableAudioPaths(): string[] {
  const found = new Set<string>();
  for (const dir of [PUBLIC_AUDIO_DIR, DIST_AUDIO_DIR]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      if (/\.(mp3|wav|ogg|webm|m4a|aac)$/i.test(entry)) {
        found.add(`/audio/${entry}`);
      }
    }
  }
  return Array.from(found);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health probe
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'queryflow-story',
      geminiConfigured: Boolean(aiClient),
      ttsConfigured: Boolean(aiClient && GEMINI_TTS_MODEL),
      mode: IS_PRODUCTION ? 'production' : 'development',
    });
  });

  // Dynamic manifest of static /audio/* files so missing default files never cause 404 console noise
  app.get('/api/audio/manifest', (_req: Request, res: Response) => {
    res.json({ files: listAvailableAudioPaths() });
  });

  // OAuth provider configuration flags (secrets never exposed to client)
  app.get('/api/auth/providers', (_req: Request, res: Response) => {
    res.json({
      google: Boolean((process.env.GOOGLE_CLIENT_ID || '').trim()),
      linkedin: Boolean((process.env.LINKEDIN_CLIENT_ID || '').trim()),
      github: Boolean((process.env.GITHUB_CLIENT_ID || '').trim()),
      apple: Boolean((process.env.APPLE_CLIENT_ID || '').trim()),
    });
  });

  // Seamless local workspace entry (no login wall when auth env vars are absent)
  app.get('/api/workspace/session', (req: Request, res: Response) => {
    const providedCode = String(req.header('x-workspace-code') || '').trim();
    const isAuthed = !AUTH_REQUIRED || (providedCode.length > 0 && providedCode === AUTH_ACCESS_CODE);

    res.json({
      mode: AUTH_REQUIRED ? 'auth-required' : 'local-demo',
      authenticated: isAuthed,
      geminiConfigured: Boolean(aiClient),
      workspace: {
        name: AUTH_REQUIRED ? 'QueryFlow Story Workspace' : 'Local Demo Workspace',
        user: 'Lead Analyst',
        role: 'BI Storyteller',
        datasetName: 'warehouse.orders_fy25 (1,200 rows)',
      },
    });
  });

  app.post('/api/workspace/unlock', (req: Request, res: Response) => {
    if (!AUTH_REQUIRED) {
      res.json({ authenticated: true, mode: 'local-demo' });
      return;
    }
    const code = String(req.body?.code || '').trim();
    if (code && code === AUTH_ACCESS_CODE) {
      res.json({ authenticated: true, mode: 'auth-required' });
      return;
    }
    res.status(401).json({ authenticated: false, message: 'Invalid workspace access code.' });
  });

  // Priority 2 TTS endpoint — cached in-memory, returns { available: false } cleanly when unconfigured
  app.post('/api/story/tts', async (req: Request, res: Response) => {
    const chapterId = String(req.body?.chapterId || '').trim();
    const lang = String(req.body?.lang || 'en-US').trim();
    const text = String(req.body?.text || '').trim();

    if (!chapterId || !text) {
      res.json({ available: false });
      return;
    }

    if (!aiClient || !GEMINI_TTS_MODEL) {
      res.json({ available: false });
      return;
    }

    const cacheKey = `${chapterId}:${lang}:${hashText(text)}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({
        available: true,
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        cached: true,
      });
      return;
    }

    try {
      const voiceName = lang === 'en-US' ? 'Aoede' : 'Kore';
      const response = await aiClient.models.generateContent({
        model: GEMINI_TTS_MODEL,
        contents: `Read the following business intelligence narration naturally and clearly in ${lang}. Output speech only:\n\n${text}`,
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      const rawData = part?.inlineData?.data;
      const rawMime = part?.inlineData?.mimeType || 'audio/pcm;rate=24000';

      if (!rawData) {
        res.json({ available: false });
        return;
      }

      const needsWavWrap = /pcm|l16/i.test(rawMime);
      const audioBase64 = needsWavWrap
        ? pcm16ToWavBase64(rawData, parseSampleRate(rawMime))
        : rawData;
      const mimeType = needsWavWrap ? 'audio/wav' : rawMime;

      setBoundedTtsCache(cacheKey, { audioBase64, mimeType });

      res.json({
        available: true,
        audioBase64,
        mimeType,
        cached: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown TTS error';
      console.warn(`[tts-fallback] Gemini TTS unavailable (${msg}); returning available:false.`);
      res.json({ available: false });
    }
  });

  // Grounded executive Q&A / briefing helper (Gemini when set, deterministic offline fallback otherwise)
  app.post('/api/story/insight', async (req: Request, res: Response) => {
    const body = req.body || {};
    const fallback = buildOfflineInsight(body);

    if (!aiClient) {
      res.json(fallback);
      return;
    }

    try {
      const kpiLines = (Array.isArray(body.kpis) ? body.kpis : [])
        .map((k: { label?: string; value?: string; delta?: string }) => `- ${k.label}: ${k.value} (${k.delta})`)
        .join('\n');

      const prompt = [
        'You are a concise executive BI analyst assisting a presenter in English.',
        'Ground your response strictly in the chapter evidence below. Do not invent numbers.',
        `Chapter: ${body.chapterTitle || ''}`,
        `Headline Takeaway: ${body.headlineTakeaway || ''}`,
        `KPIs:\n${kpiLines}`,
        `SQL Audit:\n${body.sqlQuery || ''}`,
        `Slide Note: ${body.slideNotes?.talkingPoint || ''}`,
        `User Question: ${body.question || 'Give a 2-sentence executive summary and 3 crisp bullet takeaways.'}`,
        'Respond as valid JSON with keys: "answer" (string, max 60 words) and "bulletPoints" (array of 3 concise strings).',
      ].join('\n\n');

      const response = await aiClient.models.generateContent({
        model: GEMINI_TEXT_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.json(fallback);
        return;
      }

      const parsed = JSON.parse(rawText) as { answer?: string; bulletPoints?: unknown };
      const answer = typeof parsed.answer === 'string' && parsed.answer.trim()
        ? parsed.answer.trim()
        : fallback.answer;
      const bulletPoints = Array.isArray(parsed.bulletPoints)
        ? parsed.bulletPoints.map((item) => String(item)).filter(Boolean).slice(0, 4)
        : fallback.bulletPoints;

      res.json({
        mode: 'gemini',
        chapterId: fallback.chapterId,
        answer,
        bulletPoints: bulletPoints.length > 0 ? bulletPoints : fallback.bulletPoints,
        groundedMetrics: fallback.groundedMetrics,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown Gemini insight error';
      console.warn(`[insight-fallback] Using deterministic fallback (${msg}).`);
      res.json(fallback);
    }
  });

  // Strict /audio/* guard BEFORE Vite / SPA fallback so missing /audio/chapter-N.mp3 returns 404 (never HTML)
  app.use('/audio', (req: Request, res: Response) => {
    const resolved = resolveSafeAudioFile(req.path);
    if (!resolved) {
      res.status(404).json({ available: false, error: 'Audio file not present in public/audio.' });
      return;
    }
    res.sendFile(resolved);
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`QueryFlow Story server running on http://localhost:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start QueryFlow Story server:', err);
  process.exit(1);
});
