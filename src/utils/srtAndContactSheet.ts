import type { ContactSheetItem, PacingConfig, ScriptBeat, SrtCue } from '../types';

export function formatSecToMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatSecToSrtTime(sec: number): string {
  const safe = Math.max(0, sec);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(Math.min(999, ms)).padStart(3, '0')}`;
}

export function parseTimeToSec(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

export function computePacingMetrics(config: PacingConfig) {
  const safeEpisodes = Math.max(1, config.totalEpisodes);
  const targetTotalSec = Math.max(60, config.targetTotalMinutes * 60);
  const perEpisodeSec = Math.round(targetTotalSec / safeEpisodes);
  const perEpisodeWords = Math.round((perEpisodeSec / 60) * config.wordsPerMinute);
  const clipsPerEpisode = Math.max(4, Math.round(perEpisodeSec / Math.max(2, config.avgClipSeconds)));

  const setupSec = Math.round((perEpisodeSec * config.setupPct) / 100);
  const conflictSec = Math.round((perEpisodeSec * config.conflictPct) / 100);
  const twistSec = Math.max(0, perEpisodeSec - setupSec - conflictSec);

  const sourceTotalMin = safeEpisodes * config.avgEpisodeMinutes;
  const compressionRatio = Number((sourceTotalMin / Math.max(1, config.targetTotalMinutes)).toFixed(1));
  const estContactSheetsPerEp = Math.max(1, Math.ceil((config.avgEpisodeMinutes * 60) / (10 * 16)));

  return {
    perEpisodeSec,
    perEpisodeWords,
    clipsPerEpisode,
    setupSec,
    conflictSec,
    twistSec,
    sourceTotalMin,
    compressionRatio,
    estContactSheetsPerEp,
  };
}

export function parseSrtText(raw: string): SrtCue[] {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\n{2,}/);
  const cues: SrtCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;
    const [startRaw, endRaw] = lines[timeLineIdx].split('-->').map((s) => s.trim().split(' ')[0]);
    const text = lines.slice(timeLineIdx + 1).join(' ').replace(/<[^>]+>/g, '');
    cues.push({
      index: cues.length + 1,
      startTime: startRaw,
      endTime: endRaw,
      startSec: parseTimeToSec(startRaw),
      endSec: parseTimeToSec(endRaw),
      text,
    });
  }
  return cues;
}

export function buildSyncedBanglaSrt(beats: ScriptBeat[]): string {
  let cursor = 0;
  return beats
    .map((beat, idx) => {
      const dur = beat.actualAudioSec || beat.estimatedAudioSec || 4;
      const startStr = formatSecToSrtTime(cursor);
      cursor += dur;
      const endStr = formatSecToSrtTime(cursor);
      return `${idx + 1}\n${startStr} --> ${endStr}\n${beat.narrationBn.trim()}\n`;
    })
    .join('\n');
}

export function buildFfmpegShellScript(
  inputFilename: string,
  episodeNum: number,
  beats: ScriptBeat[]
): string {
  const safeInput = inputFilename || `episode_${String(episodeNum).padStart(2, '0')}.mp4`;
  const lines: string[] = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    `INPUT_VIDEO="${safeInput}"`,
    `OUT_DIR="build_ep${String(episodeNum).padStart(2, '0')}"`,
    'mkdir -p "$OUT_DIR"',
    'rm -f "$OUT_DIR/concat.txt"',
    '',
    '# Audio-locked keyframe-accurate clip cutting (replaces glitchy -c copy)',
  ];

  beats.forEach((beat, idx) => {
    const startSec = Math.max(0, beat.clipStartSec);
    const targetDur = Math.max(2.0, Number((beat.actualAudioSec || beat.estimatedAudioSec || 4).toFixed(2)));
    const clipFile = `clip_${String(idx + 1).padStart(3, '0')}.mp4`;
    const cropFilter = beat.antiCopyrightCrop
      ? 'crop=iw*0.94:ih*0.94,scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1'
      : 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1';

    lines.push(
      `ffmpeg -y -ss ${startSec.toFixed(2)} -i "$INPUT_VIDEO" -t ${targetDur.toFixed(2)} -vf "${cropFilter}" -c:v libx264 -preset ultrafast -crf 23 -pix_fmt yuv420p -r 30 -an "$OUT_DIR/${clipFile}"`,
      `echo "file '${clipFile}'" >> "$OUT_DIR/concat.txt"`
    );
  });

  lines.push(
    '',
    '# Concatenate visual track and merge generated Bangla narration WAV/MP3',
    `ffmpeg -y -f concat -safe 0 -i "$OUT_DIR/concat.txt" -c copy "$OUT_DIR/visual_merged.mp4"`,
    `# Put your synced edge-tts / Gemini TTS audio as narration_ep${String(episodeNum).padStart(2, '0')}.wav`,
    `ffmpeg -y -i "$OUT_DIR/visual_merged.mp4" -i "narration_ep${String(episodeNum).padStart(2, '0')}.wav" -c:v copy -c:a aac -b:a 128k -af "loudnorm=I=-14:TP=-1.5:LRA=11" -shortest "ep${String(episodeNum).padStart(2, '0')}_recap.mp4"`,
    `echo "Created ep${String(episodeNum).padStart(2, '0')}_recap.mp4"`
  );

  return lines.join('\n');
}

export async function generateContactSheetsFromVideo(
  file: File,
  intervalSec: number,
  maxSheets: number,
  onProgress?: (percent: number, label: string) => void
): Promise<{ durationSec: number; sheets: ContactSheetItem[] }> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'auto';
  video.muted = true;
  video.playsInline = true;
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('ভিডিও ফাইলটি ব্রাউজারে লোড করা যায়নি (সমর্থিত ফরম্যাট: MP4/WebM)।'));
    });

    const durationSec = video.duration || 0;
    if (!Number.isFinite(durationSec) || durationSec <= 0) {
      throw new Error('ভিডিওর দৈর্ঘ্য সঠিকভাবে পাওয়া যায়নি।');
    }

    const totalPossibleFrames = Math.max(1, Math.floor(durationSec / intervalSec));
    const maxFrames = Math.min(totalPossibleFrames, maxSheets * 16);
    const effectiveInterval = totalPossibleFrames > maxFrames
      ? durationSec / maxFrames
      : intervalSec;

    const cellW = 320;
    const cellH = 180;
    const cols = 4;
    const rows = 4;

    const sheets: ContactSheetItem[] = [];
    const totalSheets = Math.ceil(maxFrames / 16);

    for (let sIdx = 0; sIdx < totalSheets; sIdx++) {
      const canvas = document.createElement('canvas');
      canvas.width = cellW * cols;
      canvas.height = cellH * rows;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context তৈরি করা যায়নি।');

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const startFrame = sIdx * 16;
      const endFrame = Math.min(maxFrames, startFrame + 16);
      const sheetStartSec = startFrame * effectiveInterval;
      let sheetEndSec = sheetStartSec;

      for (let f = startFrame; f < endFrame; f++) {
        const localIdx = f - startFrame;
        const col = localIdx % cols;
        const row = Math.floor(localIdx / cols);
        const targetSec = Math.min(durationSec - 0.2, f * effectiveInterval);
        sheetEndSec = targetSec;

        video.currentTime = targetSec;
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
        });

        const x = col * cellW;
        const y = row * cellH;
        ctx.drawImage(video, x, y, cellW, cellH);

        // Burn timestamp badge on top-left of cell
        const label = formatSecToMmSs(targetSec);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.fillRect(x + 6, y + 6, 62, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px "IBM Plex Mono", monospace';
        ctx.fillText(label, x + 13, y + 23);

        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cellW, cellH);

        if (onProgress) {
          const pct = Math.round(((f + 1) / maxFrames) * 100);
          onProgress(pct, `ফ্রেম ক্যাপচার ${f + 1}/${maxFrames} (${label})`);
        }
      }

      sheets.push({
        index: sIdx + 1,
        startSec: sheetStartSec,
        endSec: sheetEndSec,
        frameCount: endFrame - startFrame,
        intervalSec: Number(effectiveInterval.toFixed(1)),
        dataUrl: canvas.toDataURL('image/jpeg', 0.82),
      });
    }

    return { durationSec, sheets };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const SAMPLE_KDRAMA_SRT = `1
00:00:14,000 --> 00:00:18,500
Soo-jin: You shouldn't have come to the harbor tonight. They are watching every exit.

2
00:00:42,000 --> 00:00:46,500
Min-ho: I had no choice. The ledger with Chairman Park's signature is inside that locker.

3
00:02:10,000 --> 00:02:15,000
Detective Han: Block the north pier! Nobody leaves this warehouse until we find the flash drive.

4
00:04:05,000 --> 00:04:09,500
Min-ho: Wait—why is my brother's ring lying on the floor?

5
00:06:18,000 --> 00:06:23,000
Chairman Park (on phone): Make sure Min-ho doesn't reach the prosecutor's office before dawn.

6
00:08:50,000 --> 00:08:55,000
Soo-jin: Run, Min-ho! Take the black sedan—I'll hold them off here!`;

export const SAMPLE_ACTION_EVENTS = [
  {
    id: 'sample_1',
    startTime: '00:12',
    endTime: '00:17',
    startSec: 12,
    endSec: 17,
    characters: 'সু-জিন ও মিন-হো',
    action: 'বৃষ্টির মধ্যে অন্ধকার বন্দরের কন্টেইনারের আড়ালে লুকিয়ে ফিসফিস করে কথা বলছে',
    emotion: 'উদ্বেগ ও আতঙ্ক',
    isSilentScene: false,
    visualScore: 8,
  },
  {
    id: 'sample_2',
    startTime: '01:05',
    endTime: '01:10',
    startSec: 65,
    endSec: 70,
    characters: 'মিন-হো',
    action: 'তালাবদ্ধ লকার ভেঙে চামড়ার ব্যাগ থেকে একটি গোপন ফাইল বের করছে (নীরব দৃশ্য)',
    emotion: 'রহস্যময়',
    isSilentScene: true,
    visualScore: 9,
  },
  {
    id: 'sample_3',
    startTime: '02:08',
    endTime: '02:14',
    startSec: 128,
    endSec: 134,
    characters: 'ডিটেক্টিভ হান ও পুলিশ টিম',
    action: 'টর্চলাইট হাতে গুদামের দরজা ভেঙে ভেতরে ঢুকছে',
    emotion: 'টানটান উত্তেজনা',
    isSilentScene: false,
    visualScore: 8,
  },
  {
    id: 'sample_4',
    startTime: '04:02',
    endTime: '04:07',
    startSec: 242,
    endSec: 247,
    characters: 'মিন-হো',
    action: 'মেঝেতে পড়ে থাকা একটি রূপার আংটি কুড়িয়ে নিয়ে হতবাক হয়ে তাকিয়ে থাকে (নীরব দৃশ্য)',
    emotion: 'বিস্ময় ও শোক',
    isSilentScene: true,
    visualScore: 10,
  },
  {
    id: 'sample_5',
    startTime: '06:16',
    endTime: '06:21',
    startSec: 376,
    endSec: 381,
    characters: 'চেয়ারম্যান পার্ক',
    action: 'বিলাসবহুল অফিসের জানালায় দাঁড়িয়ে ঠান্ডা গলায় ফোনে নির্দেশ দিচ্ছে',
    emotion: 'নিষ্ঠুরতা',
    isSilentScene: false,
    visualScore: 8,
  },
  {
    id: 'sample_6',
    startTime: '08:48',
    endTime: '08:54',
    startSec: 528,
    endSec: 534,
    characters: 'মিন-হো ও সু-জিন',
    action: 'মিন-হো কালো গাড়িতে উঠে দ্রুত পালিয়ে যাচ্ছে আর সু-জিন পেছনে দাঁড়িয়ে পথ আটকাচ্ছে',
    emotion: 'চরম নাটকীয় টুইস্ট',
    isSilentScene: true,
    visualScore: 10,
  },
];
