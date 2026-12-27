import {
  CheckCircle2,
  Download,
  Volume2,
  Plus,
  Trash2,
  Terminal,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { useState } from 'react';
import type {
  EpisodeWorkspaceState,
  NarrativePhase,
  PacingConfig,
  ScriptBeat,
  SeriesMemory,
} from '../types';
import {
  buildFfmpegShellScript,
  buildSyncedBanglaSrt,
  computePacingMetrics,
  formatSecToMmSs,
  parseTimeToSec,
} from '../utils/srtAndContactSheet';

interface ReviewVoiceViewProps {
  pacing: PacingConfig;
  memory: SeriesMemory;
  onChangeMemory: (next: SeriesMemory) => void;
  episode: EpisodeWorkspaceState;
  onChangeEpisode: (next: EpisodeWorkspaceState) => void;
}

const GEMINI_VOICES = [
  { id: 'Kore', label: 'Kore (স্বাভাবিক নারী গল্পকার)' },
  { id: 'Charon', label: 'Charon (গম্ভীর পুরুষ থ্রিলার)' },
  { id: 'Puck', label: 'Puck (প্রাণবন্ত বর্ণনা)' },
  { id: 'Fenrir', label: 'Fenrir (দৃঢ় ও নাটকীয়)' },
  { id: 'Zephyr', label: 'Zephyr (মসৃণ ও স্পষ্ট)' },
];

export default function ReviewVoiceView({
  pacing,
  memory,
  onChangeMemory,
  episode,
  onChangeEpisode,
}: ReviewVoiceViewProps) {
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFfmpegModal, setShowFfmpegModal] = useState(false);

  const metrics = computePacingMetrics(pacing);

  const totalWords = episode.beats.reduce(
    (sum, b) => sum + b.narrationBn.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  const totalDurationSec = episode.beats.reduce(
    (sum, b) => sum + (b.actualAudioSec || b.estimatedAudioSec || 0),
    0
  );

  function updateBeat(id: string, patch: Partial<ScriptBeat>) {
    onChangeEpisode({
      ...episode,
      beats: episode.beats.map((b) => {
        if (b.id !== id) return b;
        const updated = { ...b, ...patch };
        if (patch.clipStart !== undefined) {
          updated.clipStartSec = parseTimeToSec(patch.clipStart);
        }
        if (patch.clipEnd !== undefined) {
          updated.clipEndSec = parseTimeToSec(patch.clipEnd);
        }
        if (patch.narrationBn !== undefined && !updated.actualAudioSec) {
          const wc = patch.narrationBn.trim().split(/\s+/).filter(Boolean).length;
          updated.estimatedAudioSec = Math.max(2, Number((wc / 2.25).toFixed(1)));
        }
        return updated;
      }),
    });
  }

  function addBeat() {
    const nextOrder = episode.beats.length + 1;
    const newBeat: ScriptBeat = {
      id: `beat_${Date.now()}`,
      order: nextOrder,
      phase: 'conflict',
      clipStart: '00:00',
      clipEnd: '00:04',
      clipStartSec: 0,
      clipEndSec: 4,
      narrationBn: 'নতুন দৃশ্যের বাংলা বর্ণনা লিখুন।',
      ttsPhoneticBn: 'নতুন দৃশ্যের বাংলা বর্ণনা লিখুন।',
      visualCue: 'ক্লিপের দৃশ্য বিবরণ',
      antiCopyrightCrop: true,
      muteOriginalAudio: true,
      estimatedAudioSec: 3.5,
    };
    onChangeEpisode({
      ...episode,
      beats: [...episode.beats, newBeat],
    });
  }

  function removeBeat(id: string) {
    onChangeEpisode({
      ...episode,
      beats: episode.beats
        .filter((b) => b.id !== id)
        .map((b, idx) => ({ ...b, order: idx + 1 })),
    });
  }

  async function synthesizeBeatVoice(beat: ScriptBeat) {
    setErrorMsg(null);
    setTtsLoadingId(beat.id);
    try {
      const textToSpeak = (beat.ttsPhoneticBn || beat.narrationBn).trim();
      const res = await fetch('/api/tts-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          voice: selectedVoice,
          style: `Expressive Bengali ${memory.narratorTone} series narrator`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ভয়েস তৈরি করা যায়নি।');
      }

      const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      const audio = new Audio(dataUrl);
      await new Promise<void>((resolve) => {
        audio.onloadedmetadata = () => resolve();
        audio.onerror = () => resolve();
      });

      const exactSec = Number.isFinite(audio.duration) && audio.duration > 0
        ? Number(audio.duration.toFixed(2))
        : beat.estimatedAudioSec;

      updateBeat(beat.id, {
        audioDataUrl: dataUrl,
        actualAudioSec: exactSec,
      });

      audio.play().catch(() => {});
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'TTS প্রিভিউ ব্যর্থ হয়েছে।');
    } finally {
      setTtsLoadingId(null);
    }
  }

  function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleApproveEpisode() {
    onChangeEpisode({ ...episode, approved: true });
    const existing = memory.previousEpisodes.find((e) => e.episode === episode.episodeNumber);
    const summaryText =
      existing?.summaryBn ||
      episode.beats
        .slice(-2)
        .map((b) => b.narrationBn)
        .join(' ');
    const others = memory.previousEpisodes.filter((e) => e.episode !== episode.episodeNumber);
    onChangeMemory({
      ...memory,
      previousEpisodes: [
        ...others,
        {
          episode: episode.episodeNumber,
          title: episode.episodeTitle,
          summaryBn: summaryText,
          approved: true,
        },
      ].sort((a, b) => a.episode - b.episode),
    });
  }

  const srtContent = buildSyncedBanglaSrt(episode.beats);
  const ffmpegScript = buildFfmpegShellScript(
    episode.videoFileName,
    episode.episodeNumber,
    episode.beats
  );

  if (episode.beats.length === 0) {
    return (
      <section className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
        <h2 className="text-lg font-bold text-slate-900">এখনো কোনো স্ক্রিপ্ট জেনারেট করা হয়নি</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          প্রথমে &ldquo;ভিশন ও স্ক্রিপ্ট স্টুডিও&rdquo; ট্যাব থেকে একটি পর্বের স্ক্রিপ্ট তৈরি করুন অথবা স্যাম্পল ডেমো চালান—তারপর এখানে প্রতিটি লাইন এডিট, বাংলা ভয়েস প্রিভিউ এবং .srt/.sh এক্সপোর্ট করতে পারবেন।
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Budget & Export Toolbar */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-mono text-slate-500">
              পর্ব {episode.episodeNumber} · {episode.beats.length}টি বিট · শব্দ {totalWords}/{metrics.perEpisodeWords} · সময় {formatSecToMmSs(totalDurationSec)}/{formatSecToMmSs(metrics.perEpisodeSec)}
            </p>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              ২-মিনিটের রিভিউ, বাংলা ভয়েস প্রিভিউ ও অ্যাপ্রুভ
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              aria-label="TTS ভয়েস"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md"
            >
              {GEMINI_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleApproveEpisode}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                episode.approved
                  ? 'bg-[#16A34A] text-white'
                  : 'bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {episode.approved ? 'পর্ব অ্যাপ্রুভড' : 'Approve & Save Memory'}
            </button>
          </div>
        </div>

        {/* Episode Hook */}
        {episode.episodeHookBn && (
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <label className="block text-xs font-semibold text-[#1E3A8A] mb-1">
              Cold-Open হুক (শুরুর আকর্ষণীয় লাইন)
            </label>
            <input
              type="text"
              value={episode.episodeHookBn}
              onChange={(e) => onChangeEpisode({ ...episode, episodeHookBn: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
        )}

        {/* Export Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() =>
              downloadTextFile(`ep${String(episode.episodeNumber).padStart(2, '0')}_bangla.srt`, srtContent)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Synced বাংলা .SRT ডাউনলোড
          </button>

          <button
            type="button"
            onClick={() =>
              downloadTextFile(`render_ep${String(episode.episodeNumber).padStart(2, '0')}.sh`, ffmpegScript)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            FFmpeg রেন্ডার স্ক্রিপ্ট (.sh) ডাউনলোড
          </button>

          <button
            type="button"
            onClick={() => setShowFfmpegModal((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
            {showFfmpegModal ? 'FFmpeg কমান্ড লুকান' : 'FFmpeg কমান্ড প্রিভিউ'}
          </button>

          <button
            type="button"
            onClick={addBeat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer ml-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            নতুন বিট যোগ
          </button>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {showFfmpegModal && (
          <pre className="p-4 text-xs font-mono bg-slate-900 text-slate-100 rounded-md overflow-x-auto max-h-64">
            {ffmpegScript}
          </pre>
        )}
      </section>

      {/* Beats Editor List */}
      <section className="space-y-3">
        {episode.beats.map((beat) => (
          <article
            key={beat.id}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-mono font-bold text-slate-900">#{beat.order}</span>
                <select
                  value={beat.phase}
                  onChange={(e) =>
                    updateBeat(beat.id, { phase: e.target.value as NarrativePhase })
                  }
                  className="px-2 py-1 text-xs font-medium bg-slate-50 border border-slate-300 rounded"
                >
                  <option value="setup">শুরু ও সেটআপ</option>
                  <option value="conflict">মূল ঘটনা ও অ্যাকশন</option>
                  <option value="twist">টুইস্ট ও সমাপ্তি</option>
                </select>
                <div className="flex items-center gap-1.5 font-mono">
                  <input
                    type="text"
                    value={beat.clipStart}
                    onChange={(e) => updateBeat(beat.id, { clipStart: e.target.value })}
                    className="w-16 px-2 py-1 text-xs bg-slate-50 border border-slate-300 rounded text-center"
                    aria-label="Clip start"
                  />
                  <span className="text-slate-400">→</span>
                  <input
                    type="text"
                    value={beat.clipEnd}
                    onChange={(e) => updateBeat(beat.id, { clipEnd: e.target.value })}
                    className="w-16 px-2 py-1 text-xs bg-slate-50 border border-slate-300 rounded text-center"
                    aria-label="Clip end"
                  />
                </div>
                <span className="font-mono text-slate-600 tabular-nums">
                  {beat.actualAudioSec
                    ? `লকড অডিও: ${beat.actualAudioSec}s`
                    : `আনুমানিক: ${beat.estimatedAudioSec}s`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => synthesizeBeatVoice(beat)}
                  disabled={ttsLoadingId === beat.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] bg-blue-50 hover:bg-blue-100 disabled:opacity-50 rounded-md cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {ttsLoadingId === beat.id ? 'তৈরি হচ্ছে...' : 'ভয়েস শুনুন'}
                </button>
                <button
                  type="button"
                  onClick={() => removeBeat(beat.id)}
                  className="p-1.5 text-slate-400 hover:text-[#DC2626] cursor-pointer"
                  aria-label="বিট মুছুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  প্রমিত বাংলা স্ক্রিপ্ট (দর্শকের .SRT সাবটাইটেলে যাবে)
                </label>
                <textarea
                  rows={2}
                  value={beat.narrationBn}
                  onChange={(e) => updateBeat(beat.id, { narrationBn: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div className="lg:col-span-5 space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  TTS ফোনেটিক উচ্চারণ (শুধু ভয়েস পড়ার জন্য)
                </label>
                <textarea
                  rows={2}
                  value={beat.ttsPhoneticBn}
                  onChange={(e) => updateBeat(beat.id, { ttsPhoneticBn: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs text-slate-600">
              <span>দৃশ্য সংকেত: {beat.visualCue}</span>
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={beat.antiCopyrightCrop}
                    onChange={(e) =>
                      updateBeat(beat.id, { antiCopyrightCrop: e.target.checked })
                    }
                  />
                  <span>৯৪% ক্রপ-জুম</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={beat.muteOriginalAudio}
                    onChange={(e) =>
                      updateBeat(beat.id, { muteOriginalAudio: e.target.checked })
                    }
                  />
                  <span>মূল অডিও মিউট</span>
                </label>
              </div>
            </div>

            {beat.audioDataUrl && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <audio controls src={beat.audioDataUrl} className="h-9 flex-1 min-w-[220px]" />
                <a
                  href={beat.audioDataUrl}
                  download={`ep${episode.episodeNumber}_beat${beat.order}.wav`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  WAV
                </a>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
