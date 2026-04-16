interface WordDiff {
  word: string;
  userWord: string;
  status: 'correct' | 'diacritic_missing' | 'wrong';
}

interface WordDiffDisplayProps {
  diff: WordDiff[];
  userInput: string;
  correctAnswer: string;
  message: string;
  score: number;
}

const STATUS_CONFIG = {
  correct: { icon: '✅', bg: 'rgba(34,197,94,0.12)', border: '#22C55E', label: 'Correct' },
  diacritic_missing: { icon: '⚠️', bg: 'rgba(245,158,11,0.12)', border: '#F59E0B', label: 'Diacritics missing' },
  wrong: { icon: '✗', bg: 'rgba(239,68,68,0.10)', border: '#EF4444', label: 'Wrong word' },
};

export default function WordDiffDisplay({ diff, message, score, correctAnswer }: WordDiffDisplayProps) {
  return (
    <div className="w-full space-y-4">
      {/* Score bar */}
      <div className="flex items-center gap-3">
        <span
          className="text-2xl font-display font-bold"
          style={{ color: score >= 50 ? '#22C55E' : score >= 30 ? '#F59E0B' : '#EF4444' }}
        >
          {score}%
        </span>
        <div className="flex-1 progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${score}%`,
              background: score >= 50 ? '#22C55E' : score >= 30 ? '#F59E0B' : '#EF4444',
            }}
          />
        </div>
      </div>

      {/* Message */}
      <p className="text-sm font-body" style={{ color: 'var(--color-text-secondary)' }}>
        {message}
      </p>

      {/* Legend */}
      <div className="flex gap-4 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
          <span key={key} className="flex items-center gap-1">
            <span>{cfg.icon}</span> {cfg.label}
          </span>
        ))}
      </div>

      {/* Word diff */}
      <div className="rounded-card p-4 space-y-3" style={{ background: 'var(--color-surface-raised)' }}>
        <p className="text-xs font-body font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>
          Word breakdown
        </p>
        <div className="flex flex-wrap gap-2">
          {diff.map((item, i) => {
            const cfg = STATUS_CONFIG[item.status];
            return (
              <div
                key={i}
                className="rounded-btn px-3 py-2"
                style={{
                  background: cfg.bg,
                  border: `1.5px solid ${cfg.border}`,
                  minWidth: 60,
                }}
              >
                <div
                  className="text-xs font-mono text-center"
                  style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--color-text-secondary)' }}
                >
                  {item.userWord || '—'}
                </div>
                <div className="text-center text-xs">{cfg.icon}</div>
                <div
                  className="text-xs font-mono text-center font-semibold"
                  style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--color-text-primary)' }}
                >
                  {item.word}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Correct answer */}
      <div className="rounded-card p-3" style={{ background: 'rgba(26,71,49,0.08)', border: '1px solid rgba(26,71,49,0.2)' }}>
        <p className="text-xs font-body mb-1" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
          Correct transcription:
        </p>
        <p className="font-mono text-sm" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--color-text-primary)' }}>
          {correctAnswer}
        </p>
      </div>
    </div>
  );
}
