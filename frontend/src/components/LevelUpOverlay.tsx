import { useEffect } from 'react';
import { motion } from 'framer-motion';

interface LevelUpOverlayProps {
  nextLevel: 'medium' | 'hard' | 'summary';
  onDone: () => void;
}

const LEVEL_LABELS = {
  medium: { label: 'Level 2: Medium', emoji: '🟡', subtitle: 'Now you type the transcription yourself.' },
  hard: { label: 'Level 3: Hard', emoji: '🔴', subtitle: 'Complex audio. Show us your best work.' },
  summary: { label: 'Complete!', emoji: '🏆', subtitle: 'You made it through all three levels!' },
};

export default function LevelUpOverlay({ nextLevel, onDone }: LevelUpOverlayProps) {
  const cfg = LEVEL_LABELS[nextLevel];

  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ background: 'var(--color-primary)' }}
    >
      {/* Particle burst */}
      {Array.from({ length: 20 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-3 h-3 rounded-full"
          style={{
            background: i % 3 === 0 ? '#F5A623' : i % 3 === 1 ? '#22C55E' : '#FDD17A',
            left: '50%',
            top: '50%',
          }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{
            x: (Math.random() - 0.5) * 600,
            y: (Math.random() - 0.5) * 600,
            scale: [0, 1.5, 0],
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 1.2, delay: i * 0.04, ease: 'easeOut' }}
        />
      ))}

      <motion.div
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
        className="text-center"
      >
        <div className="text-8xl mb-4">{cfg.emoji}</div>
        <motion.h1
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-4xl font-display font-bold text-white mb-3"
        >
          {cfg.label}
        </motion.h1>
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-xl text-white/80 font-body"
        >
          {cfg.subtitle}
        </motion.p>
      </motion.div>
    </motion.div>
  );
}
