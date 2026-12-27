import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClients(): { ai: GoogleGenAI; audioAi: GoogleGenAI } {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const audioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return { ai, audioAi };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = msg.includes('429') || msg.includes('503') || msg.includes('RESOURCE_EXHAUSTED');
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 1200 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function parseSeconds(ts: string): number {
  const parts = ts.trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

const app = express();
app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    hasServerKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

interface SheetPayload {
  index: number;
  startSec: number;
  endSec: number;
  dataUrl: string;
}

app.post('/api/analyze-frames', async (req: Request, res: Response) => {
  try {
    const { ai } = getAiClients();
    const { sheets, seriesTitle, episodeNumber } = req.body as {
      sheets?: SheetPayload[];
      seriesTitle?: string;
      episodeNumber?: number;
    };

    if (!Array.isArray(sheets) || sheets.length === 0) {
      res.status(400).json({ error: 'কমপক্ষে একটি ৪×৪ Contact Sheet ইমেজ প্রয়োজন।' });
      return;
    }

    const allEvents: Array<{
      id: string;
      startTime: string;
      endTime: string;
      startSec: number;
      endSec: number;
      characters: string;
      action: string;
      emotion: string;
      isSilentScene: boolean;
      visualScore: number;
    }> = [];

    for (const sheet of sheets.slice(0, 4)) {
      const base64Data = sheet.dataUrl.includes(',')
        ? sheet.dataUrl.split(',')[1]
        : sheet.dataUrl;

      const prompt = [
        `Analyze this 4x4 video contact sheet for "${seriesTitle || 'Drama Series'}" Episode ${episodeNumber || 1}.`,
        `Each cell has a visible MM:SS timestamp burned into its top-left corner (covering roughly ${Math.floor(sheet.startSec)}s to ${Math.floor(sheet.endSec)}s).`,
        `Identify 4 to 8 distinct visual scenes or physical actions (especially silent actions like running, crying, phone calls, fighting, eating, hiding, confrontations) that work well as 3-5 second B-roll recap clips.`,
        `Write action and emotion concisely in Bengali, keeping timestamps strictly matching the burned-in cell labels.`,
      ].join(' ');

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: [
            {
              type: 'image',
              mime_type: 'image/jpeg',
              data: base64Data,
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
          system_instruction:
            'You are a precise film editor analyzing 4x4 contact sheets. Return only factual visual actions observed in the frames.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                events: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      startTime: { type: 'string', description: 'MM:SS start timestamp from frame' },
                      endTime: { type: 'string', description: 'MM:SS end timestamp (3-6s later)' },
                      characters: { type: 'string', description: 'Characters visible in Bengali' },
                      action: { type: 'string', description: 'Physical visual action in Bengali' },
                      emotion: { type: 'string', description: 'Mood or emotion in Bengali' },
                      isSilentScene: { type: 'boolean', description: 'True if primarily visual/silent action' },
                      visualScore: { type: 'integer', description: '1-10 cinematic recap value' },
                    },
                    required: [
                      'startTime',
                      'endTime',
                      'characters',
                      'action',
                      'emotion',
                      'isSilentScene',
                      'visualScore',
                    ],
                  },
                },
              },
              required: ['events'],
            },
          },
          store: false,
        })
      );

      const raw = interaction.output_text?.trim() || '{"events":[]}';
      const parsed = JSON.parse(raw) as {
        events?: Array<{
          startTime: string;
          endTime: string;
          characters: string;
          action: string;
          emotion: string;
          isSilentScene: boolean;
          visualScore: number;
        }>;
      };

      for (const ev of parsed.events || []) {
        const startSec = parseSeconds(ev.startTime);
        const endSec = Math.max(startSec + 3, parseSeconds(ev.endTime));
        allEvents.push({
          id: `ev_${sheet.index}_${allEvents.length + 1}`,
          startTime: ev.startTime,
          endTime: ev.endTime,
          startSec,
          endSec,
          characters: ev.characters,
          action: ev.action,
          emotion: ev.emotion,
          isSilentScene: Boolean(ev.isSilentScene),
          visualScore: Number(ev.visualScore) || 7,
        });
      }
    }

    res.json({ events: allEvents });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Vision analysis failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/generate-script', async (req: Request, res: Response) => {
  try {
    const { ai } = getAiClients();
    const {
      seriesTitle,
      languageOrigin,
      narratorTone,
      episodeNumber,
      episodeTitle,
      targetSeconds,
      targetWords,
      targetClips,
      setupPct,
      conflictPct,
      twistPct,
      srtText,
      actionEvents,
      glossary,
      previousSummary,
    } = req.body as {
      seriesTitle: string;
      languageOrigin: string;
      narratorTone: string;
      episodeNumber: number;
      episodeTitle: string;
      targetSeconds: number;
      targetWords: number;
      targetClips: number;
      setupPct: number;
      conflictPct: number;
      twistPct: number;
      srtText: string;
      actionEvents: Array<{
        startTime: string;
        endTime: string;
        characters: string;
        action: string;
        emotion: string;
        isSilentScene: boolean;
      }>;
      glossary: Array<{ original: string; bangla: string; phonetic: string; role: string }>;
      previousSummary: string;
    };

    if (!srtText?.trim() && (!Array.isArray(actionEvents) || actionEvents.length === 0)) {
      res.status(400).json({ error: 'স্ক্রিপ্ট তৈরির জন্য সাবটাইটেল অথবা ভিশন অ্যাকশন লগ প্রয়োজন।' });
      return;
    }

    const clampedClips = Math.max(4, Math.min(28, Number(targetClips) || 12));
    const trimmedSrt = (srtText || '').slice(0, 24000);
    const glossaryText =
      glossary && glossary.length > 0
        ? glossary.map((g) => `${g.original} -> ${g.bangla} (উচ্চারণ: ${g.phonetic || g.bangla}, ভূমিকা: ${g.role})`).join('\n')
        : 'None provided yet — extract and normalize recurring character names consistently.';

    const prompt = `
আপনি একজন অভিজ্ঞ বাংলা ইউটিউব মুভি/সিরিজ এক্সপ্লেনার স্ক্রিপ্ট রাইটার ও ভিডিও এডিটর।

[সিরিজ তথ্য]
- সিরিজের নাম: ${seriesTitle || 'অজানা সিরিজ'} (${languageOrigin || 'K-Drama'})
- পর্ব নম্বর: ${episodeNumber || 1} — "${episodeTitle || `পর্ব ${episodeNumber || 1}`}"
- কথার ধরন: ${narratorTone || 'dramatic'}
- আগের পর্বের সারসংক্ষেপ (Continuity): ${previousSummary || 'এটি প্রথম পর্ব বা আগের সারসংক্ষেপ নেই।'}

[চরিত্রের নামের গ্লসারি (অবশ্যই মানতে হবে)]
${glossaryText}

[ক্যালকুলেটর বাজেট ও প্যাসিং নিয়ম]
- মোট লক্ষ্য সময়: ${targetSeconds} সেকেন্ড
- মোট বাংলা শব্দ সংখ্যা: প্রায় ${targetWords} শব্দ (কঠোরভাবে কাছাকাছি রাখুন)
- মোট বিট/ক্লিপ সংখ্যা: ${clampedClips}টি বিট (প্রতি বিট ৩-৫ সেকেন্ডের ক্লিপের সাথে মিল রেখে)
- গল্পের সময় বণ্টন: শুরু ও সেটআপ ${setupPct}% | মূল ঘটনা ও অ্যাকশন ${conflictPct}% | টুইস্ট ও সমাপ্তি ${twistPct}%

[ভিশন অ্যাকশন লগ]
${JSON.stringify(actionEvents || [], null, 2)}

[সাবটাইটেল / ডায়লগ ডেটা]
${trimmedSrt || 'সাবটাইটেল দেওয়া হয়নি, ভিশন অ্যাকশন লগ থেকে ধারাবাহিক গল্প তৈরি করুন।'}

নির্দেশনা:
১. সাবটাইটেল ও ভিশন অ্যাকশন মিলিয়ে প্রতিটি বিটের জন্য স্বাভাবিক, আকর্ষণীয় বাংলা ন্যারেটিভ লিখুন (ক্লিশে বা যান্ত্রিক অনুবাদ এড়িয়ে চলুন)।
২. প্রতিটি বিটের সাথে সবচেয়ে মানানসই ক্লিপের start/end টাইমস্ট্যাম্প (MM:SS) দিন; নীরব দৃশ্যগুলোকেও গুরুত্ব দিন।
৩. ttsPhoneticBn ফিল্ডে বিদেশি নামগুলোর সহজ বাংলা উচ্চারণ দিন (যেমন "Lee Min-ho" -> "লি মিন-হো"), যাতে TTS ঠিকমতো পড়ে, আর narrationBn ফিল্ডে দর্শকের সাবটাইটেলের জন্য পরিষ্কার বাংলা বানান রাখুন।
৪. প্রতিটি বিটের estimatedAudioSec হিসাব করুন (বাংলায় প্রতি সেকেন্ডে ~২.২৫ শব্দ)।
`;

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'Generate accurate, tightly paced Bengali series recap beats matched to timestamps. Return valid JSON only.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              episode_hook_bn: {
                type: 'string',
                description: '1-2 sentence engaging Bengali cold-open hook for this episode',
              },
              updated_summary_bn: {
                type: 'string',
                description: '3-sentence Bengali continuity summary for the next episode',
              },
              detected_characters: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    original: { type: 'string' },
                    bangla: { type: 'string' },
                    phonetic: { type: 'string' },
                    role: { type: 'string' },
                  },
                  required: ['original', 'bangla', 'phonetic', 'role'],
                },
              },
              beats: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    phase: { type: 'string', enum: ['setup', 'conflict', 'twist'] },
                    clipStart: { type: 'string', description: 'MM:SS' },
                    clipEnd: { type: 'string', description: 'MM:SS' },
                    narrationBn: { type: 'string' },
                    ttsPhoneticBn: { type: 'string' },
                    visualCue: { type: 'string' },
                    estimatedAudioSec: { type: 'number' },
                  },
                  required: [
                    'phase',
                    'clipStart',
                    'clipEnd',
                    'narrationBn',
                    'ttsPhoneticBn',
                    'visualCue',
                    'estimatedAudioSec',
                  ],
                },
              },
            },
            required: ['episode_hook_bn', 'updated_summary_bn', 'detected_characters', 'beats'],
          },
        },
        store: false,
      })
    );

    const rawText = interaction.output_text?.trim() || '{}';
    const data = JSON.parse(rawText) as {
      episode_hook_bn?: string;
      updated_summary_bn?: string;
      detected_characters?: Array<{ original: string; bangla: string; phonetic: string; role: string }>;
      beats?: Array<{
        phase: 'setup' | 'conflict' | 'twist';
        clipStart: string;
        clipEnd: string;
        narrationBn: string;
        ttsPhoneticBn: string;
        visualCue: string;
        estimatedAudioSec: number;
      }>;
    };

    const normalizedBeats = (data.beats || []).map((b, idx) => {
      const startSec = parseSeconds(b.clipStart);
      const rawEnd = parseSeconds(b.clipEnd);
      const endSec = rawEnd > startSec ? rawEnd : startSec + 4;
      const wordCount = b.narrationBn.trim().split(/\s+/).filter(Boolean).length;
      const est = Number(b.estimatedAudioSec) || Number((wordCount / 2.25).toFixed(1));
      return {
        id: `beat_${idx + 1}`,
        order: idx + 1,
        phase: b.phase || 'conflict',
        clipStart: b.clipStart,
        clipEnd: b.clipEnd,
        clipStartSec: startSec,
        clipEndSec: endSec,
        narrationBn: b.narrationBn,
        ttsPhoneticBn: b.ttsPhoneticBn || b.narrationBn,
        visualCue: b.visualCue,
        antiCopyrightCrop: true,
        muteOriginalAudio: true,
        estimatedAudioSec: est,
      };
    });

    res.json({
      episode_hook_bn: data.episode_hook_bn || '',
      updated_summary_bn: data.updated_summary_bn || '',
      detected_characters: data.detected_characters || [],
      beats: normalizedBeats,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Script generation failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/tts-preview', async (req: Request, res: Response) => {
  try {
    const { audioAi } = getAiClients();
    const { text, voice, style } = req.body as {
      text?: string;
      voice?: string;
      style?: string;
    };

    if (!text?.trim()) {
      res.status(400).json({ error: 'ভয়েস তৈরির জন্য বাংলা টেক্সট দিন।' });
      return;
    }

    const allowedVoices = ['Kore', 'Charon', 'Puck', 'Fenrir', 'Zephyr'];
    const selectedVoice = allowedVoices.includes(voice || '') ? (voice as string) : 'Kore';

    const interaction = await withRetry(() =>
      audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: text.slice(0, 1800),
            annotations: [
              {
                type: 'speech_metadata',
                style:
                  style ||
                  'Expressive Bengali YouTube drama storyteller, clear pronunciation, natural pacing',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              voice: selectedVoice,
            },
          ],
        },
        store: false,
      })
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'TTS মডেল থেকে কোনো অডিও ডেটা পাওয়া যায়নি।' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'TTS preview failed.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Series Explainer Studio running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
