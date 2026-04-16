interface LevelBadgeProps {
  level: 'easy' | 'medium' | 'hard';
  questionIndex?: number;
  totalQuestions?: number;
  score?: number;
}

const LEVEL_CONFIG = {
  easy: { label: 'Level 1: Easy', color: '#22C55E', bg: 'rgba(34,197,94,0.12)', emoji: '🟢' },
  medium: { label: 'Level 2: Medium', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', emoji: '🟡' },
  hard: { label: 'Level 3: Hard', color: '#EF4444', bg: 'rgba(239,68,68,0.12)', emoji: '🔴' },
};

export default function LevelBadge({ level, questionIndex, totalQuestions, score }: LevelBadgeProps) {
  const cfg = LEVEL_CONFIG[level];
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span
        className="px-3 py-1.5 rounded-pill text-sm font-display font-bold"
        style={{ background: cfg.bg, color: cfg.color }}
      >
        {cfg.emoji} {cfg.label}
      </span>
      {questionIndex !== undefined && totalQuestions !== undefined && (
        <span className="text-sm font-body" style={{ color: 'var(--color-text-secondary)' }}>
          Question {questionIndex} of {totalQuestions}
        </span>
      )}
      {score !== undefined && (
        <span
          className="ml-auto text-sm font-display font-bold"
          style={{ color: 'var(--color-accent)' }}
        >
          ⭐ {score} pts
        </span>
      )}
    </div>
  );
}
