import { useEffect, useState } from 'react';
import CalculatorMemoryView from './components/CalculatorMemoryView';
import PlanAuditView from './components/PlanAuditView';
import ReviewVoiceView from './components/ReviewVoiceView';
import StudioPipelineView from './components/StudioPipelineView';
import TermuxBundleView from './components/TermuxBundleView';
import type {
  EpisodeWorkspaceState,
  PacingConfig,
  SeriesMemory,
  WorkspaceTab,
} from './types';

const STORAGE_KEY_PACING = 'series_explainer_pacing_v1';
const STORAGE_KEY_MEMORY = 'series_explainer_memory_v1';
const STORAGE_KEY_EPISODE = 'series_explainer_episode_v1';

const DEFAULT_PACING: PacingConfig = {
  totalEpisodes: 16,
  avgEpisodeMinutes: 60,
  targetTotalMinutes: 30,
  wordsPerMinute: 135,
  avgClipSeconds: 3.5,
  setupPct: 25,
  conflictPct: 50,
  twistPct: 25,
};

const DEFAULT_MEMORY: SeriesMemory = {
  seriesTitle: 'Shadow Harbor',
  languageOrigin: 'Korean Drama',
  narratorTone: 'dramatic',
  glossary: [
    {
      id: 'g1',
      original: 'Min-ho',
      bangla: 'মিন-হো',
      phonetic: 'মিন হো',
      role: 'মূল চরিত্র',
    },
    {
      id: 'g2',
      original: 'Soo-jin',
      bangla: 'সু-জিন',
      phonetic: 'সু জিন',
      role: 'সহযোগী',
    },
  ],
  previousEpisodes: [],
};

const DEFAULT_EPISODE: EpisodeWorkspaceState = {
  episodeNumber: 1,
  episodeTitle: 'পর্ব ১ — প্রথম সূচনা',
  videoFileName: '',
  videoDurationSec: 0,
  frameIntervalSec: 10,
  contactSheets: [],
  srtRawText: '',
  actionEvents: [],
  episodeHookBn: '',
  beats: [],
  approved: false,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'audit', label: 'প্ল্যান ও গ্যাপ' },
  { id: 'calculator', label: 'ক্যালকুলেটর' },
  { id: 'studio', label: 'ভিশন ও স্ক্রিপ্ট' },
  { id: 'review', label: 'রিভিউ ও ভয়েস' },
  { id: 'bundle', label: 'Termux বান্ডেল' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('audit');
  const [pacing, setPacing] = useState<PacingConfig>(() =>
    loadJson(STORAGE_KEY_PACING, DEFAULT_PACING)
  );
  const [memory, setMemory] = useState<SeriesMemory>(() =>
    loadJson(STORAGE_KEY_MEMORY, DEFAULT_MEMORY)
  );
  const [episode, setEpisode] = useState<EpisodeWorkspaceState>(() =>
    loadJson(STORAGE_KEY_EPISODE, DEFAULT_EPISODE)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PACING, JSON.stringify(pacing));
    } catch {
      // ignore storage quota limits
    }
  }, [pacing]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MEMORY, JSON.stringify(memory));
    } catch {
      // ignore storage quota limits
    }
  }, [memory]);

  useEffect(() => {
    try {
      // Avoid storing heavy base64 contact sheets or audio dataURLs in localStorage
      const lightEpisode: EpisodeWorkspaceState = {
        ...episode,
        contactSheets: [],
        beats: episode.beats.map((b) => ({ ...b, audioDataUrl: undefined })),
      };
      localStorage.setItem(STORAGE_KEY_EPISODE, JSON.stringify(lightEpisode));
    } catch {
      // ignore storage quota limits
    }
  }, [episode]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            সিরিজ এক্সপ্লেনার স্টুডিও
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-6 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#1D4ED8] text-[#1E3A8A] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              পর্ব তৈরি শুরু
            </button>
          </div>
        </div>

        {/* Mobile Secondary Scrollable Nav */}
        <nav
          aria-label="মোবাইল নেভিগেশন"
          className="md:hidden flex items-center gap-4 px-4 border-t border-slate-100 overflow-x-auto bg-white"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[#1D4ED8] text-[#1E3A8A] font-semibold'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'audit' && <PlanAuditView onNavigate={setActiveTab} />}
        {activeTab === 'calculator' && (
          <CalculatorMemoryView
            pacing={pacing}
            onChangePacing={setPacing}
            memory={memory}
            onChangeMemory={setMemory}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'studio' && (
          <StudioPipelineView
            pacing={pacing}
            memory={memory}
            onChangeMemory={setMemory}
            episode={episode}
            onChangeEpisode={setEpisode}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'review' && (
          <ReviewVoiceView
            pacing={pacing}
            memory={memory}
            onChangeMemory={setMemory}
            episode={episode}
            onChangeEpisode={setEpisode}
          />
        )}
        {activeTab === 'bundle' && <TermuxBundleView />}
      </main>
    </div>
  );
}
