import { motion } from 'framer-motion';

export type CardState = 'idle' | 'selected' | 'correct' | 'incorrect';

interface AnswerCardProps {
  text: string;
  state: CardState;
  onClick: () => void;
  disabled?: boolean;
}

export default function AnswerCard({ text, state, onClick, disabled }: AnswerCardProps) {
  const stateStyles: Record<CardState, { bg: string; border: string; color: string; icon: string | null }> = {
    idle: {
      bg: 'var(--color-surface)',
      border: 'var(--color-border)',
      color: 'var(--color-text-primary)',
      icon: null,
    },
    selected: {
      bg: 'rgba(26,71,49,0.08)',
      border: 'var(--color-primary)',
      color: 'var(--color-primary)',
      icon: null,
    },
    correct: {
      bg: 'rgba(34,197,94,0.12)',
      border: '#22C55E',
      color: '#16A34A',
      icon: '✓',
    },
    incorrect: {
      bg: 'rgba(239,68,68,0.10)',
      border: '#EF4444',
      color: '#DC2626',
      icon: '✗',
    },
  };

  const s = stateStyles[state];

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled || state === 'correct' || state === 'incorrect'}
      whileHover={state === 'idle' ? { scale: 1.02 } : {}}
      whileTap={state === 'idle' ? { scale: 0.98 } : {}}
      animate={
        state === 'incorrect'
          ? { x: [0, -8, 8, -6, 6, 0] }
          : state === 'correct'
          ? { scale: [1, 1.05, 1] }
          : {}
      }
      transition={{ duration: 0.4 }}
      className="w-full text-left p-4 rounded-card flex items-start gap-3 cursor-pointer transition-all"
      style={{
        background: s.bg,
        border: `2px solid ${s.border}`,
        color: s.color,
        minHeight: 72,
        boxShadow: state === 'idle' ? '0 1px 6px rgba(0,0,0,0.05)' : undefined,
      }}
      aria-pressed={state === 'selected'}
    >
      <span
        className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold mt-0.5"
        style={{
          background: state === 'idle' || state === 'selected'
            ? 'var(--color-surface-raised)'
            : s.icon === '✓' ? '#22C55E' : '#EF4444',
          color: state === 'correct' || state === 'incorrect' ? 'white' : 'var(--color-text-secondary)',
          transition: 'all 0.2s',
        }}
      >
        {s.icon ?? ''}
      </span>
      <span className="font-mono text-sm leading-relaxed" style={{ fontFamily: 'JetBrains Mono, monospace', flex: 1 }}>
        {text}
      </span>
    </motion.button>
  );
}
