import { Plus, Trash2, ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { PacingConfig, SeriesMemory, WorkspaceTab } from '../types';
import { computePacingMetrics, formatSecToMmSs } from '../utils/srtAndContactSheet';

interface CalculatorMemoryViewProps {
  pacing: PacingConfig;
  onChangePacing: (next: PacingConfig) => void;
  memory: SeriesMemory;
  onChangeMemory: (next: SeriesMemory) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

const PRESETS: Array<{ label: string; config: PacingConfig }> = [
  {
    label: 'মিনি ওয়েব সিরিজ (১০ × ৪৫ মি. → ২০ মি.)',
    config: {
      totalEpisodes: 10,
      avgEpisodeMinutes: 45,
      targetTotalMinutes: 20,
      wordsPerMinute: 135,
      avgClipSeconds: 3.5,
      setupPct: 25,
      conflictPct: 50,
      twistPct: 25,
    },
  },
  {
    label: 'স্ট্যান্ডার্ড K-Drama (১৬ × ৬০ মি. → ৩০ মি.)',
    config: {
      totalEpisodes: 16,
      avgEpisodeMinutes: 60,
      targetTotalMinutes: 30,
      wordsPerMinute: 135,
      avgClipSeconds: 3.5,
      setupPct: 25,
      conflictPct: 50,
      twistPct: 25,
    },
  },
  {
    label: 'তুর্কি / বড় ড্রামা (২৪ × ৫০ মি. → ৩৫ মি.)',
    config: {
      totalEpisodes: 24,
      avgEpisodeMinutes: 50,
      targetTotalMinutes: 35,
      wordsPerMinute: 135,
      avgClipSeconds: 3.0,
      setupPct: 25,
      conflictPct: 50,
      twistPct: 25,
    },
  },
];

export default function CalculatorMemoryView({
  pacing,
  onChangePacing,
  memory,
  onChangeMemory,
  onNavigate,
}: CalculatorMemoryViewProps) {
  const [origName, setOrigName] = useState('');
  const [bnName, setBnName] = useState('');
  const [phoneticName, setPhoneticName] = useState('');
  const [charRole, setCharRole] = useState('');

  const metrics = computePacingMetrics(pacing);
  const pctSum = pacing.setupPct + pacing.conflictPct + pacing.twistPct;

  function updateField<K extends keyof PacingConfig>(key: K, value: number) {
    onChangePacing({
      ...pacing,
      [key]: Number.isFinite(value) ? value : 0,
    });
  }

  function addGlossaryItem() {
    if (!origName.trim() || !bnName.trim()) return;
    onChangeMemory({
      ...memory,
      glossary: [
        ...memory.glossary,
        {
          id: `char_${Date.now()}`,
          original: origName.trim(),
          bangla: bnName.trim(),
          phonetic: phoneticName.trim() || bnName.trim(),
          role: charRole.trim() || 'চরিত্র',
        },
      ],
    });
    setOrigName('');
    setBnName('');
    setPhoneticName('');
    setCharRole('');
  }

  function removeGlossaryItem(id: string) {
    onChangeMemory({
      ...memory,
      glossary: memory.glossary.filter((g) => g.id !== id),
    });
  }

  function removeEpisodeSummary(ep: number) {
    onChangeMemory({
      ...memory,
      previousEpisodes: memory.previousEpisodes.filter((e) => e.episode !== ep),
    });
  }

  return (
    <div className="space-y-8">
      {/* Header + Presets */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              পর্ব ক্যালকুলেটর ও সিরিজ কন্টিনিউটি মেমোরি
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              মোট পর্ব ও ভিডিওর দৈর্ঘ্য অনুযায়ী প্রতি পর্বের শব্দ-বাজেট, ক্লিপ সংখ্যা এবং ১৬ পর্ব জুড়ে চরিত্রের একই বাংলা বানান নির্ধারণ করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            এই বাজেট নিয়ে স্টুডিওতে যান
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-1">কুইক প্রিসেট:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChangePacing(preset.config)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Calculator Inputs + Live Output */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                মোট পর্ব সংখ্যা (N)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={pacing.totalEpisodes}
                onChange={(e) => updateField('totalEpisodes', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                প্রতি মূল পর্বের গড় দৈর্ঘ্য (মিনিট)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={pacing.avgEpisodeMinutes}
                onChange={(e) => updateField('avgEpisodeMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                চূড়ান্ত রিক্যাপ ভিডিওর লক্ষ্য (মিনিট)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={pacing.targetTotalMinutes}
                onChange={(e) => updateField('targetTotalMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                বাংলা বলার গতি (শব্দ / মিনিট)
              </label>
              <input
                type="number"
                min={90}
                max={200}
                value={pacing.wordsPerMinute}
                onChange={(e) => updateField('wordsPerMinute', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                গড় ক্লিপ দৈর্ঘ্য (সেকেন্ড)
              </label>
              <input
                type="number"
                step="0.5"
                min={2}
                max={8}
                value={pacing.avgClipSeconds}
                onChange={(e) => updateField('avgClipSeconds', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                গল্পের প্যাসিং (শুরু / ঘটনা / টুইস্ট %)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={10}
                  max={60}
                  value={pacing.setupPct}
                  onChange={(e) => updateField('setupPct', Number(e.target.value))}
                  aria-label="শুরু শতাংশ"
                  className="px-2 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
                <input
                  type="number"
                  min={20}
                  max={80}
                  value={pacing.conflictPct}
                  onChange={(e) => updateField('conflictPct', Number(e.target.value))}
                  aria-label="ঘটনা শতাংশ"
                  className="px-2 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
                <input
                  type="number"
                  min={10}
                  max={60}
                  value={pacing.twistPct}
                  onChange={(e) => updateField('twistPct', Number(e.target.value))}
                  aria-label="টুইস্ট শতাংশ"
                  className="px-2 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>
              {pctSum !== 100 && (
                <p className="text-xs text-[#D97706] mt-1 font-medium">
                  সতর্কতা: মোট যোগফল {pctSum}% (১০০% হওয়া উচিত)।
                </p>
              )}
            </div>
          </div>

          {/* Live Calculated Targets */}
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-bold text-slate-900">প্রতি পর্বের স্বয়ংক্রিয় টার্গেট</span>
              <span className="text-xs font-mono text-[#1E3A8A]">
                {metrics.compressionRatio}× কম্প্রেশন
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-2xl font-bold text-[#1E3A8A] font-mono tabular-nums">
                  {formatSecToMmSs(metrics.perEpisodeSec)}
                </div>
                <div className="text-xs text-slate-600">সময় ({metrics.perEpisodeSec} সেকেন্ড)</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  ~{metrics.perEpisodeWords} শব্দ
                </div>
                <div className="text-xs text-slate-600">বাংলা স্ক্রিপ্ট বাজেট</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  ~{metrics.clipsPerEpisode}টি ক্লিপ
                </div>
                <div className="text-xs text-slate-600">Audio-locked কাট</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  ~{metrics.estContactSheetsPerEp}টি গ্রিড
                </div>
                <div className="text-xs text-slate-600">Vision কল (১০ সে. গ্যাপ)</div>
              </div>
            </div>

            {/* Phase split bar */}
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex justify-between text-xs text-slate-600 font-mono tabular-nums">
                <span>শুরু: {metrics.setupSec}সে.</span>
                <span>মূল ঘটনা: {metrics.conflictSec}সে.</span>
                <span>টুইস্ট: {metrics.twistSec}সে.</span>
              </div>
              <div className="h-2.5 w-full rounded-sm overflow-hidden flex bg-slate-200">
                <div
                  style={{ width: `${pacing.setupPct}%` }}
                  className="bg-slate-500"
                  title="শুরু ও সেটআপ"
                />
                <div
                  style={{ width: `${pacing.conflictPct}%` }}
                  className="bg-[#1D4ED8]"
                  title="মূল ঘটনা ও অ্যাকশন"
                />
                <div
                  style={{ width: `${pacing.twistPct}%` }}
                  className="bg-[#0F172A]"
                  title="টুইস্ট ও সমাপ্তি"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Series Memory & Character Glossary (Gap-05 Fix) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              সিরিজ মেমোরি ও চরিত্রের নামের গ্লসারি (Gap-05 সমাধান)
            </h2>
            <p className="text-sm text-slate-600">
              এখানে সেট করা নাম ও টোন প্রতিটি পর্বের AI প্রম্পটে যাবে—ফলে পর্ব ১ থেকে ১৬ পর্যন্ত বানান ও উচ্চারণ অভিন্ন থাকবে।
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeMemory({
                seriesTitle: 'Shadow Harbor',
                languageOrigin: 'Korean Drama',
                narratorTone: 'dramatic',
                glossary: [
                  {
                    id: 'g1',
                    original: 'Min-ho',
                    bangla: 'মিন-হো',
                    phonetic: 'মিন হো',
                    role: 'প্রধান চরিত্র / তদন্তকারী',
                  },
                  {
                    id: 'g2',
                    original: 'Soo-jin',
                    bangla: 'সু-জিন',
                    phonetic: 'সু জিন',
                    role: 'সহযোগী সাংবাদিক',
                  },
                  {
                    id: 'g3',
                    original: 'Chairman Park',
                    bangla: 'চেয়ারম্যান পার্ক',
                    phonetic: 'চেয়ারম্যান পার্ক',
                    role: 'মূল খলনায়ক',
                  },
                ],
                previousEpisodes: [],
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            স্যাম্পল সিরিজ লোড
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              সিরিজের নাম
            </label>
            <input
              type="text"
              value={memory.seriesTitle}
              onChange={(e) => onChangeMemory({ ...memory, seriesTitle: e.target.value })}
              placeholder="যেমন: Vincenzo / Shadow Harbor"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              মূল ভাষা / ধরন
            </label>
            <input
              type="text"
              value={memory.languageOrigin}
              onChange={(e) => onChangeMemory({ ...memory, languageOrigin: e.target.value })}
              placeholder="Korean Drama / Turkish Series"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ন্যারেটরের ধরন (Tone)
            </label>
            <select
              value={memory.narratorTone}
              onChange={(e) =>
                onChangeMemory({
                  ...memory,
                  narratorTone: e.target.value as SeriesMemory['narratorTone'],
                })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            >
              <option value="dramatic">নাটকীয় ও রহস্যময় (Dramatic)</option>
              <option value="thriller">টানটান থ্রিলার (Thriller)</option>
              <option value="conversational">সহজ গল্প বলার ঢং (Conversational)</option>
              <option value="emotional">আবেগপ্রবণ ড্রামা (Emotional)</option>
            </select>
          </div>
        </div>

        {/* Add Glossary Entry */}
        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-700">নতুন চরিত্র যোগ করুন</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              value={origName}
              onChange={(e) => setOrigName(e.target.value)}
              placeholder="ইংরেজি নাম (Lee Min-ho)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
            <input
              type="text"
              value={bnName}
              onChange={(e) => setBnName(e.target.value)}
              placeholder="বাংলা বানান (লি মিন-হো)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
            <input
              type="text"
              value={phoneticName}
              onChange={(e) => setPhoneticName(e.target.value)}
              placeholder="TTS উচ্চারণ (লি মিন হো)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
            <input
              type="text"
              value={charRole}
              onChange={(e) => setCharRole(e.target.value)}
              placeholder="ভূমিকা (নায়ক / খলনায়ক)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
            <button
              type="button"
              onClick={addGlossaryItem}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              যোগ করুন
            </button>
          </div>
        </div>

        {/* Glossary Table */}
        {memory.glossary.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600 text-xs">
                  <th className="py-2 pr-4">মূল নাম</th>
                  <th className="py-2 pr-4">প্রমিত বাংলা (SRT)</th>
                  <th className="py-2 pr-4">TTS উচ্চারণ</th>
                  <th className="py-2 pr-4">ভূমিকা</th>
                  <th className="py-2 text-right">মুছুন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {memory.glossary.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">{item.original}</td>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{item.bangla}</td>
                    <td className="py-2.5 pr-4 text-slate-700">{item.phonetic}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{item.role}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeGlossaryItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-[#DC2626] cursor-pointer"
                        aria-label="চরিত্র মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500 py-3">
            এখনো কোনো চরিত্র যোগ করা হয়নি। স্ক্রিপ্ট জেনারেট করলে AI স্বয়ংক্রিয়ভাবেও চরিত্র ধরে নেবে।
          </p>
        )}

        {/* Saved Episode Summaries */}
        {memory.previousEpisodes.length > 0 && (
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              পূর্ববর্তী পর্বগুলোর সংরক্ষিত সারসংক্ষেপ
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
              {memory.previousEpisodes.map((ep) => (
                <div key={ep.episode} className="p-3 flex items-start justify-between gap-4 text-sm">
                  <div>
                    <div className="font-semibold text-slate-900">
                      পর্ব {ep.episode}: {ep.title}
                    </div>
                    <p className="text-slate-600 text-xs mt-1">{ep.summaryBn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeEpisodeSummary(ep.episode)}
                    className="p-1 text-slate-400 hover:text-[#DC2626] cursor-pointer"
                    aria-label="সারসংক্ষেপ মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
