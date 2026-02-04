import { ChordQuality, ThemeColors, Translations } from './types';

export const LOCAL_STORAGE_KEY = 'chordflow-state';

export const CHORD_COLORS: ThemeColors = {
  [ChordQuality.MAJOR]: 'bg-emerald-100 border-emerald-500 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-400 dark:text-emerald-100', // Stable, Bright
  [ChordQuality.MINOR]: 'bg-indigo-100 border-indigo-500 text-indigo-800 dark:bg-indigo-900/30 dark:border-indigo-400 dark:text-indigo-100', // Sad, Soft
  [ChordQuality.DOMINANT]: 'bg-amber-100 border-amber-500 text-amber-800 dark:bg-amber-900/30 dark:border-amber-400 dark:text-amber-100', // Tension
  [ChordQuality.DIMINISHED]: 'bg-rose-100 border-rose-500 text-rose-800 dark:bg-rose-900/30 dark:border-rose-400 dark:text-rose-100', // Dissonant
  [ChordQuality.AUGMENTED]: 'bg-fuchsia-100 border-fuchsia-500 text-fuchsia-800 dark:bg-fuchsia-900/30 dark:border-fuchsia-400 dark:text-fuchsia-100', // Mysterious
  [ChordQuality.MAJOR7]: 'bg-teal-100 border-teal-500 text-teal-800 dark:bg-teal-900/30 dark:border-teal-400 dark:text-teal-100', // Dreamy
  [ChordQuality.MINOR7]: 'bg-blue-100 border-blue-500 text-blue-800 dark:bg-blue-900/30 dark:border-blue-400 dark:text-blue-100', // Jazzy
};

export const RING_COLORS: ThemeColors = {
  [ChordQuality.MAJOR]: '#10b981', 
  [ChordQuality.MINOR]: '#6366f1',
  [ChordQuality.DOMINANT]: '#f59e0b',
  [ChordQuality.DIMINISHED]: '#f43f5e',
  [ChordQuality.AUGMENTED]: '#d946ef',
  [ChordQuality.MAJOR7]: '#14b8a6',
  [ChordQuality.MINOR7]: '#3b82f6',
};

export const TEXTS: Translations = {
  startPlaceholder: {
    en: 'Start Chord (e.g. Cm)',
    zh: '输入起始和弦 (如 Cm)',
    ja: '開始コード (例: Cm)',
  },
  newProgression: {
    en: 'New Flow',
    zh: '新建进行',
    ja: '新規フロー',
  },
  clear: {
    en: 'Clear',
    zh: '清空',
    ja: 'クリア',
  },
  suggestions: {
    en: 'Suggestions',
    zh: '推荐',
    ja: '提案',
  },
  aiSuggest: {
    en: 'Ask AI',
    zh: 'AI 灵感',
    ja: 'AI 提案',
  },
  interact: {
    en: 'Interact',
    zh: '交互',
    ja: '操作',
  },
  move: {
    en: 'Move',
    zh: '移动',
    ja: '移動',
  },
  legendMajor: {
    en: 'Major (Stable)',
    zh: '大调 (稳定/明亮)',
    ja: 'メジャー (安定)',
  },
  legendMinor: {
    en: 'Minor (Sad/Soft)',
    zh: '小调 (忧郁/柔和)',
    ja: 'マイナー (哀愁)',
  },
  legendDominant: {
    en: 'Dominant (Tension)',
    zh: '属七 (紧张/倾向)',
    ja: 'ドミナント (緊張)',
  },
  loading: {
    en: 'Thinking...',
    zh: '思考中...',
    ja: '考え中...',
  },
  errorApiKey: {
    en: 'API Key Missing',
    zh: '缺少 API Key',
    ja: 'APIキーがありません',
  }
};
