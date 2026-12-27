import { Film, FileText, Sparkles, Upload, Eye, CheckCircle2, AlertCircle, Play } from 'lucide-react';
import { useState } from 'react';
import type {
  ActionEvent,
  EpisodeWorkspaceState,
  PacingConfig,
  SeriesMemory,
  WorkspaceTab,
} from '../types';
import {
  computePacingMetrics,
  formatSecToMmSs,
  generateContactSheetsFromVideo,
  parseSrtText,
  SAMPLE_ACTION_EVENTS,
  SAMPLE_KDRAMA_SRT,
} from '../utils/srtAndContactSheet';

interface StudioPipelineViewProps {
  pacing: PacingConfig;
  memory: SeriesMemory;
  onChangeMemory: (next: SeriesMemory) => void;
  episode: EpisodeWorkspaceState;
  onChangeEpisode: (next: EpisodeWorkspaceState) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

export default function StudioPipelineView({
  pacing,
  memory,
  onChangeMemory,
  episode,
  onChangeEpisode,
  onNavigate,
}: StudioPipelineViewProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [maxSheets, setMaxSheets] = useState<number>(2);
  const [sheetProgress, setSheetProgress] = useState<{ active: boolean; pct: number; label: string }>({
    active: false,
    pct: 0,
    label: '',
  });
  const [visionLoading, setVisionLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const metrics = computePacingMetrics(pacing);
  const srtCues = parseSrtText(episode.srtRawText);

  async function handleBuildContactSheets() {
    if (!selectedFile) {
      setErrorMsg('প্রথমে একটি লোকাল MP4 বা WebM ভিডিও ফাইল নির্বাচন করুন।');
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    setSheetProgress({ active: true, pct: 0, label: 'ভিডিও মেটাডেটা পড়া হচ্ছে...' });

    try {
      const { durationSec, sheets } = await generateContactSheetsFromVideo(
        selectedFile,
        episode.frameIntervalSec || 10,
        maxSheets,
        (pct, label) => setSheetProgress({ active: true, pct, label })
      );
      onChangeEpisode({
        ...episode,
        videoFileName: selectedFile.name,
        videoDurationSec: Math.round(durationSec),
        contactSheets: sheets,
      });
      setStatusMsg(
        `${sheets.length}টি ৪×৪ Contact Sheet তৈরি হয়েছে (${formatSecToMmSs(durationSec)} ভিডিও থেকে, আপলোড ছাড়াই)।`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Contact Sheet তৈরি করা যায়নি।');
    } finally {
      setSheetProgress({ active: false, pct: 0, label: '' });
    }
  }

  async function handleAnalyzeFrames() {
    if (episode.contactSheets.length === 0) {
      setErrorMsg('ভিশন বিশ্লেষণের আগে কমপক্ষে একটি ৪×৪ Contact Sheet তৈরি করুন।');
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    setVisionLoading(true);
    try {
      const res = await fetch('/api/analyze-frames', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheets: episode.contactSheets.map((s) => ({
            index: s.index,
            startSec: s.startSec,
            endSec: s.endSec,
            dataUrl: s.dataUrl,
          })),
          seriesTitle: memory.seriesTitle,
          episodeNumber: episode.episodeNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gemini Vision বিশ্লেষণে সমস্যা হয়েছে।');
      }
      const events = (data.events || []) as ActionEvent[];
      onChangeEpisode({
        ...episode,
        actionEvents: events,
      });
      setStatusMsg(`Gemini Vision থেকে ${events.length}টি অ্যাকশন ও নীরব দৃশ্য শনাক্ত হয়েছে।`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Vision API কল ব্যর্থ হয়েছে।');
    } finally {
      setVisionLoading(false);
    }
  }

  async function handleSrtFileUpload(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    onChangeEpisode({
      ...episode,
      srtRawText: text,
    });
    setStatusMsg(`${file.name} থেকে সাবটাইটেল লোড হয়েছে।`);
  }

  function handleLoadSampleDemo() {
    setErrorMsg(null);
    onChangeEpisode({
      ...episode,
      episodeNumber: 1,
      episodeTitle: 'অন্ধকার বন্দরের রহস্য (Shadow Harbor Ep 1)',
      videoFileName: 'shadow_harbor_ep01.mp4',
      videoDurationSec: 540,
      srtRawText: SAMPLE_KDRAMA_SRT,
      actionEvents: SAMPLE_ACTION_EVENTS,
    });
    setStatusMsg('স্যাম্পল K-Drama পর্ব ১ (SRT + ৬টি ভিশন অ্যাকশন) লোড করা হয়েছে। এবার "বাংলা স্ক্রিপ্ট তৈরি করুন" চাপুন।');
  }

  async function handleGenerateScript() {
    if (!episode.srtRawText.trim() && episode.actionEvents.length === 0) {
      setErrorMsg('স্ক্রিপ্ট তৈরির জন্য সাবটাইটেল অথবা ভিশন অ্যাকশন লগ দিন (বা স্যাম্পল ডেমো লোড করুন)।');
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setScriptLoading(true);
    try {
      const prevSummary = memory.previousEpisodes
        .filter((e) => e.episode < episode.episodeNumber)
        .sort((a, b) => b.episode - a.episode)[0]?.summaryBn || '';

      const res = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seriesTitle: memory.seriesTitle,
          languageOrigin: memory.languageOrigin,
          narratorTone: memory.narratorTone,
          episodeNumber: episode.episodeNumber,
          episodeTitle: episode.episodeTitle,
          targetSeconds: metrics.perEpisodeSec,
          targetWords: metrics.perEpisodeWords,
          targetClips: metrics.clipsPerEpisode,
          setupPct: pacing.setupPct,
          conflictPct: pacing.conflictPct,
          twistPct: pacing.twistPct,
          srtText: episode.srtRawText,
          actionEvents: episode.actionEvents,
          glossary: memory.glossary,
          previousSummary: prevSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'স্ক্রিপ্ট জেনারেট করতে সমস্যা হয়েছে।');
      }

      // Merge any newly detected characters into series glossary if not present
      const existingOriginals = new Set(memory.glossary.map((g) => g.original.toLowerCase()));
      const newChars = (data.detected_characters || [])
        .filter((c: { original: string }) => c.original && !existingOriginals.has(c.original.toLowerCase()))
        .map((c: { original: string; bangla: string; phonetic: string; role: string }, i: number) => ({
          id: `auto_${Date.now()}_${i}`,
          original: c.original,
          bangla: c.bangla,
          phonetic: c.phonetic || c.bangla,
          role: c.role || 'চরিত্র',
        }));

      const nextEpisodes = memory.previousEpisodes.filter((e) => e.episode !== episode.episodeNumber);
      if (data.updated_summary_bn) {
        nextEpisodes.push({
          episode: episode.episodeNumber,
          title: episode.episodeTitle,
          summaryBn: data.updated_summary_bn,
          approved: false,
        });
      }

      onChangeMemory({
        ...memory,
        glossary: [...memory.glossary, ...newChars],
        previousEpisodes: nextEpisodes.sort((a, b) => a.episode - b.episode),
      });

      onChangeEpisode({
        ...episode,
        episodeHookBn: data.episode_hook_bn || '',
        beats: data.beats || [],
        approved: false,
      });

      setStatusMsg(
        `মোট ${(data.beats || []).length}টি Audio-Locked বাংলা বিট তৈরি হয়েছে! রিভিউ ও ভয়েস ট্যাবে গিয়ে যাচাই করুন।`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'স্ক্রিপ্ট তৈরি ব্যর্থ হয়েছে।');
    } finally {
      setScriptLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Episode Metadata & Target Bar */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {memory.seriesTitle || 'সিরিজ'} · লক্ষ্য সময় {formatSecToMmSs(metrics.perEpisodeSec)} · লক্ষ্য শব্দ ~{metrics.perEpisodeWords} · ক্লিপ ~{metrics.clipsPerEpisode}টি
            </p>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              ভিশন Contact Sheet ও বাংলা স্ক্রিপ্ট স্টুডিও
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadSampleDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              স্যাম্পল K-Drama ডেমো লোড
            </button>
            <button
              type="button"
              onClick={handleGenerateScript}
              disabled={scriptLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {scriptLoading ? 'স্ক্রিপ্ট তৈরি হচ্ছে...' : 'বাংলা স্ক্রিপ্ট তৈরি করুন'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">পর্ব নম্বর</label>
            <input
              type="number"
              min={1}
              value={episode.episodeNumber}
              onChange={(e) =>
                onChangeEpisode({ ...episode, episodeNumber: Math.max(1, Number(e.target.value)) })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">পর্বের শিরোনাম</label>
            <input
              type="text"
              value={episode.episodeTitle}
              onChange={(e) => onChangeEpisode({ ...episode, episodeTitle: e.target.value })}
              placeholder="পর্ব ১ — প্রথম সংঘাত"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ফ্রেম গ্যাপ (সেকেন্ড)
            </label>
            <select
              value={episode.frameIntervalSec}
              onChange={(e) =>
                onChangeEpisode({ ...episode, frameIntervalSec: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            >
              <option value={5}>প্রতি ৫ সেকেন্ডে</option>
              <option value={10}>প্রতি ১০ সেকেন্ডে</option>
              <option value={15}>প্রতি ১৫ সেকেন্ডে</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 text-sm text-[#DC2626] bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div className="flex items-center justify-between gap-3 p-3.5 text-sm text-[#166534] bg-emerald-50 border border-emerald-200 rounded-md">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
            {episode.beats.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('review')}
                className="text-xs font-semibold text-[#1E3A8A] underline whitespace-nowrap cursor-pointer"
              >
                রিভিউ ও ভয়েস দেখুন →
              </button>
            )}
          </div>
        )}
      </section>

      {/* Two-Column Pipeline Workspace: Contact Sheet Vision + Subtitle SRT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Browser-Local 4x4 Contact Sheet Builder */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-base font-bold text-slate-900">
                ১. ব্রাউজার-লোকাল ৪×৪ Contact Sheet ও Vision
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500">আপলোড ছাড়াই ফ্রেম কাটিং</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ভিডিও ফাইল (MP4 / WebM)
              </label>
              <input
                type="file"
                accept="video/mp4,video/webm,video/*"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-800 hover:file:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">সর্বোচ্চ গ্রিড</label>
              <select
                value={maxSheets}
                onChange={(e) => setMaxSheets(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
              >
                <option value={1}>১টি গ্রিড (১৬ ফ্রেম)</option>
                <option value={2}>২টি গ্রিড (৩২ ফ্রেম)</option>
                <option value={4}>৪টি গ্রিড (৬৪ ফ্রেম)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleBuildContactSheets}
              disabled={sheetProgress.active}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-md cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {sheetProgress.active ? 'গ্রিড তৈরি হচ্ছে...' : '৪×৪ গ্রিড তৈরি করুন'}
            </button>

            <button
              type="button"
              onClick={handleAnalyzeFrames}
              disabled={visionLoading || episode.contactSheets.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] disabled:opacity-50 rounded-md cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {visionLoading ? 'Gemini Vision বিশ্লেষণ চলছে...' : 'Gemini Vision দিয়ে অ্যাকশন খুঁজুন'}
            </button>
          </div>

          {sheetProgress.active && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono text-slate-600">
                <span>{sheetProgress.label}</span>
                <span>{sheetProgress.pct}%</span>
              </div>
              <div className="h-2 bg-slate-200 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-[#1D4ED8] transition-all duration-150"
                  style={{ width: `${sheetProgress.pct}%` }}
                />
              </div>
            </div>
          )}

          {/* Contact Sheet Previews */}
          {episode.contactSheets.length > 0 ? (
            <div className="space-y-3">
              {episode.contactSheets.map((sheet) => (
                <div key={sheet.index} className="border border-slate-200 rounded-md overflow-hidden">
                  <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 flex justify-between text-xs font-mono text-slate-600">
                    <span>
                      গ্রিড #{sheet.index} · {sheet.frameCount} ফ্রেম
                    </span>
                    <span>
                      {formatSecToMmSs(sheet.startSec)} – {formatSecToMmSs(sheet.endSec)}
                    </span>
                  </div>
                  <img
                    src={sheet.dataUrl}
                    alt={`Contact Sheet ${sheet.index}`}
                    className="w-full h-auto block"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-slate-300 rounded-md p-6 text-center text-xs text-slate-500">
              কোনো ভিডিও সিলেক্ট করে &ldquo;৪×৪ গ্রিড তৈরি করুন&rdquo; চাপলে এখানে টাইমস্ট্যাম্পসহ ফ্রেম গ্রিড দেখাবে (অথবা উপরে স্যাম্পল ডেমো লোড করুন)।
            </div>
          )}
        </section>

        {/* Right: SRT Input & Vision Action Log */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-base font-bold text-slate-900">২. সাবটাইটেল (.srt) ও অ্যাকশন লগ</h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {srtCues.length}টি ডায়লগ
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                সাবটাইটেল আপলোড বা পেস্ট করুন
              </label>
              <label className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer">
                .SRT / .VTT ফাইল
                <input
                  type="file"
                  accept=".srt,.vtt,.txt"
                  className="hidden"
                  onChange={(e) => handleSrtFileUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <textarea
              rows={8}
              value={episode.srtRawText}
              onChange={(e) => onChangeEpisode({ ...episode, srtRawText: e.target.value })}
              placeholder="এখানে .srt সাবটাইটেল পেস্ট করুন..."
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          {/* Detected Vision Actions */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                শনাক্তকৃত ভিশন অ্যাকশন ({episode.actionEvents.length})
              </h3>
              <span className="text-xs text-slate-500">নীরব দৃশ্যসহ</span>
            </div>

            {episode.actionEvents.length > 0 ? (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-md">
                {episode.actionEvents.map((ev) => (
                  <div key={ev.id} className="p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between font-mono text-slate-500">
                      <span className="font-semibold text-[#1E3A8A]">
                        {ev.startTime} → {ev.endTime}
                      </span>
                      <span>
                        {ev.isSilentScene ? 'নীরব দৃশ্য' : 'ডায়লগ দৃশ্য'} · স্কোর {ev.visualScore}/10
                      </span>
                    </div>
                    <div className="font-semibold text-slate-900">{ev.characters}</div>
                    <div className="text-slate-700">{ev.action}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-2">
                এখনো কোনো ভিশন অ্যাকশন নেই। Contact Sheet বিশ্লেষণ করুন অথবা স্যাম্পল ডেমো লোড করুন।
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
