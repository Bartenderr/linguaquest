export type RankTier =
  | 'seedling'
  | 'apprentice'
  | 'scribe'
  | 'linguist'
  | 'senior_scribe'
  | 'expert'
  | 'grand_master';

export interface RankConfig {
  tier: RankTier;
  label: string;
  emoji: string;
  color: string;
  bg: string;
  border: string;
  minScore: number;
  maxScore: number;
  earningsMultiplier: number;
  earningsLabel: string;
  taskPool: string;
  description: string;
  perks: string[];
}

export const RANKS: RankConfig[] = [
  {
    tier: 'seedling',
    label: 'Seedling',
    emoji: '🌱',
    color: '#6B7280',
    bg: 'rgba(107,114,128,0.10)',
    border: 'rgba(107,114,128,0.3)',
    minScore: 0,
    maxScore: 24,
    earningsMultiplier: 1.0,
    earningsLabel: 'Base rate',
    taskPool: 'Starter tasks',
    description: 'You completed the challenge. Every expert started here.',
    perks: ['Access to starter task pool', 'Basic transcription tasks'],
  },
  {
    tier: 'apprentice',
    label: 'Apprentice',
    emoji: '📖',
    color: '#0EA5E9',
    bg: 'rgba(14,165,233,0.10)',
    border: 'rgba(14,165,233,0.3)',
    minScore: 25,
    maxScore: 44,
    earningsMultiplier: 1.1,
    earningsLabel: '+10% rate',
    taskPool: 'Standard pool',
    description: 'Showing solid promise. You understand the fundamentals.',
    perks: ['Standard task pool', '+10% earnings bonus', 'Short-form audio tasks'],
  },
  {
    tier: 'scribe',
    label: 'Scribe',
    emoji: '✍️',
    color: '#22C55E',
    bg: 'rgba(34,197,94,0.10)',
    border: 'rgba(34,197,94,0.3)',
    minScore: 45,
    maxScore: 59,
    earningsMultiplier: 1.25,
    earningsLabel: '+25% rate',
    taskPool: 'Expanded pool',
    description: 'Qualified and capable. Your diacritic accuracy is reliable.',
    perks: ['Expanded task pool', '+25% earnings bonus', 'Medium-length audio tasks', 'Weekly bonus tasks'],
  },
  {
    tier: 'linguist',
    label: 'Linguist',
    emoji: '🔤',
    color: '#F59E0B',
    bg: 'rgba(245,158,11,0.10)',
    border: 'rgba(245,158,11,0.3)',
    minScore: 60,
    maxScore: 74,
    earningsMultiplier: 1.4,
    earningsLabel: '+40% rate',
    taskPool: 'Priority queue',
    description: 'Strong accuracy across all levels. You're in the priority pool.',
    perks: ['Priority task queue', '+40% earnings bonus', 'Complex sentence tasks', 'Faster task assignment'],
  },
  {
    tier: 'senior_scribe',
    label: 'Senior Scribe',
    emoji: '🌟',
    color: '#F97316',
    bg: 'rgba(249,115,22,0.10)',
    border: 'rgba(249,115,22,0.3)',
    minScore: 75,
    maxScore: 84,
    earningsMultiplier: 1.6,
    earningsLabel: '+60% rate',
    taskPool: 'Premium tasks',
    description: 'Exceptional precision. You qualify for premium task categories.',
    perks: ['Premium task pool', '+60% earnings bonus', 'Proverb & cultural tasks', 'Priority support', 'Bonus review pool'],
  },
  {
    tier: 'expert',
    label: 'Expert',
    emoji: '🏆',
    color: '#8B5CF6',
    bg: 'rgba(139,92,246,0.10)',
    border: 'rgba(139,92,246,0.3)',
    minScore: 85,
    maxScore: 94,
    earningsMultiplier: 1.8,
    earningsLabel: '+80% rate',
    taskPool: 'Advanced pool',
    description: 'Outstanding. You\'re among the top contributors on the platform.',
    perks: ['Advanced task pool', '+80% earnings bonus', 'Quality review tasks', 'Training new contributors', 'Monthly performance bonus'],
  },
  {
    tier: 'grand_master',
    label: 'Grand Master',
    emoji: '💎',
    color: '#EC4899',
    bg: 'rgba(236,72,153,0.12)',
    border: 'rgba(236,72,153,0.4)',
    minScore: 95,
    maxScore: 100,
    earningsMultiplier: 2.0,
    earningsLabel: '2× rate',
    taskPool: 'Elite & special projects',
    description: 'Flawless. You have achieved the highest qualification level.',
    perks: ['Elite task pool', '2× earnings', 'Special research projects', 'Language consultant access', 'Featured contributor status', 'Priority payment processing'],
  },
];

export function getRankFromScore(score: number): RankConfig {
  const rank = [...RANKS].reverse().find(r => score >= r.minScore);
  return rank ?? RANKS[0];
}

export function getNextRank(current: RankTier): RankConfig | null {
  const idx = RANKS.findIndex(r => r.tier === current);
  return idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
}

export function getPointsToNextRank(score: number, current: RankTier): number | null {
  const next = getNextRank(current);
  if (!next) return null;
  return next.minScore - score;
}
