export type WorkspaceTab = 'audit' | 'calculator' | 'studio' | 'review' | 'bundle';

export type NarrativePhase = 'setup' | 'conflict' | 'twist';

export interface CharacterGlossaryEntry {
  id: string;
  original: string;
  bangla: string;
  phonetic: string;
  role: string;
}

export interface EpisodeSummaryEntry {
  episode: number;
  title: string;
  summaryBn: string;
  approved: boolean;
}

export interface SeriesMemory {
  seriesTitle: string;
  languageOrigin: string;
  narratorTone: 'dramatic' | 'conversational' | 'thriller' | 'emotional';
  glossary: CharacterGlossaryEntry[];
  previousEpisodes: EpisodeSummaryEntry[];
}

export interface PacingConfig {
  totalEpisodes: number;
  avgEpisodeMinutes: number;
  targetTotalMinutes: number;
  wordsPerMinute: number;
  avgClipSeconds: number;
  setupPct: number;
  conflictPct: number;
  twistPct: number;
}

export interface ContactSheetItem {
  index: number;
  startSec: number;
  endSec: number;
  frameCount: number;
  intervalSec: number;
  dataUrl: string;
}

export interface ActionEvent {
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
}

export interface ScriptBeat {
  id: string;
  order: number;
  phase: NarrativePhase;
  clipStart: string;
  clipEnd: string;
  clipStartSec: number;
  clipEndSec: number;
  narrationBn: string;
  ttsPhoneticBn: string;
  visualCue: string;
  antiCopyrightCrop: boolean;
  muteOriginalAudio: boolean;
  estimatedAudioSec: number;
  actualAudioSec?: number;
  audioDataUrl?: string;
}

export interface SrtCue {
  index: number;
  startTime: string;
  endTime: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface EpisodeWorkspaceState {
  episodeNumber: number;
  episodeTitle: string;
  videoFileName: string;
  videoDurationSec: number;
  frameIntervalSec: number;
  contactSheets: ContactSheetItem[];
  srtRawText: string;
  actionEvents: ActionEvent[];
  episodeHookBn: string;
  beats: ScriptBeat[];
  approved: boolean;
}

export interface GapAuditItem {
  id: string;
  severity: 'critical' | 'high' | 'medium';
  area: string;
  originalPlanGap: string;
  engineeringFix: string;
  impact: string;
}

export interface TermuxFileEntry {
  filename: string;
  path: string;
  language: 'python' | 'html' | 'text' | 'bash';
  purposeBn: string;
  content: string;
}
