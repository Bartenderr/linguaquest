import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useGameStore } from '../store/gameStore';
import Mascot from '../components/Mascot';
import Confetti from '../components/Confetti';
import ThemeToggle from '../components/ThemeToggle';
import { getRankFromScore } from '../lib/rankUtils';

type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond';

const BADGE_CONFIG: Record<BadgeTier, { emoji: string; label: string; color: string; bg: string; description: string }> = {
  bronze:  { emoji: '🥉', label: 'Bronze',  color: '#92400E', bg: 'rgba(146,64,14,0.12)',  description: 'Completed all levels' },
  silver:  { emoji: '🥈', label: 'Silver',  color: '#6B7280', bg: 'rgba(107,114,128,0.12)', description: 'Passed Easy + Medium' },
  gold:    { emoji: '🥇', label: 'Gold',    color: '#D97706', bg: 'rgba(217,119,6,0.12)',   description: 'High accuracy across all levels' },
  diamond: { emoji: '💎', label: 'Diamond', color: '#6D28D9', bg: 'rgba(109,40,217,0.12)',  description: 'Near-perfect performance' },
};

function AnimatedScore({ target }: { target: number }) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 1800;
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  return <span>{display}</span>;
}

export default function Summary() {
  const navigate = useNavigate();
  const { easyResults, mediumResults, hardResults, badge, totalScore, languageSet, resetSession, setBadge, setTotalScore } = useGameStore();

  const [serverBadge, setServerBadge] = useState<BadgeTier | null>(null);
  const [serverScore, setServerScore] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showBadge, setShowBadge] = useState(false);

  const easyScore = easyResults.length
    ? Math.round((easyResults.filter(r => r.isCorrect).length / easyResults.length) * 100)
    : 0;
  const mediumScore = mediumResults.length
    ? Math.round(Math.max(...mediumResults.map(r => r.score ?? 0)))
    : 0;
  const hardScore = hardResults.length
    ? Math.round(hardResults.reduce((s, r) => s + (r.score ?? 0), 0) / hardResults.length)
    : 0;

  const displayBadge = (serverBadge ?? badge ?? 'bronze') as BadgeTier;
  const displayScore = serverScore ?? totalScore;
  const badgeCfg = BADGE_CONFIG[displayBadge];
  const rank = getRankFromScore(displayScore);

  useEffect(() => {
    const complete = async () => {
      try {
        const res = await api.session.complete();
        // Store mainProjectUrl for the welcome page
        sessionStorage.setItem('mainProjectUrl', res.mainProjectUrl ?? '');
        setServerBadge(res.badge as BadgeTier);
        setServerScore(res.totalScore);
        setBadge(res.badge as 'bronze' | 'silver' | 'gold' | 'diamond');
        setTotalScore(res.totalScore);
      } catch {
        // Best-effort — still show the page with local scores
      }
    };
    complete();

    setTimeout(() => { setShowBadge(true); setShowConfetti(true); }, 400);
    setTimeout(() => setShowConfetti(false), 4000);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      <Confetti active={showConfetti} />

      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-xl font-display font-bold" style={{ color: 'var(--color-primary)' }}>
          Lingua<span style={{ color: 'var(--color-accent)' }}>Quest</span>
        </span>
        <ThemeToggle />
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 flex flex-col gap-8">

        {/* Badge + mascot reveal */}
        <motion.div
          className="flex flex-col items-center gap-4 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Mascot state="celebrating" size="md" />

          <motion.div
            initial={{ scale: 0, rotate: -15 }}
            animate={showBadge ? { scale: 1, rotate: 0 } : {}}
            transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.3 }}
            className="w-36 h-36 rounded-full flex flex-col items-center justify-center"
            style={{
              background: badgeCfg.bg,
              border: `3px solid ${badgeCfg.color}`,
              boxShadow: `0 8px 32px ${badgeCfg.color}44`,
            }}
          >
            <span className="text-5xl">{badgeCfg.emoji}</span>
            <span className="text-sm font-display font-bold mt-1" style={{ color: badgeCfg.color }}>
              {badgeCfg.label}
            </span>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
            <h1 className="text-3xl font-display font-bold" style={{ color: 'var(--color-text-primary)' }}>
              Challenge Complete!
            </h1>
            <p className="font-body mt-1" style={{ color: 'var(--color-text-secondary)' }}>
              {badgeCfg.description}
            </p>
          </motion.div>

          {/* Total score odometer */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.0 }}
            className="text-5xl font-display font-bold"
            style={{ color: 'var(--color-accent)' }}
          >
            <AnimatedScore target={displayScore} />
            <span className="text-2xl ml-1 font-body font-normal" style={{ color: 'var(--color-text-secondary)' }}>pts</span>
          </motion.div>

          {/* Rank sneak-peek */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.3 }}
            className="px-4 py-2 rounded-pill text-sm font-body font-semibold"
            style={{ background: rank.bg, color: rank.color, border: `1px solid ${rank.border}` }}
          >
            {rank.emoji} You earned the <strong>{rank.label}</strong> rank
          </motion.div>
        </motion.div>

        {/* Score breakdown cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="grid grid-cols-3 gap-4"
        >
          {[
            { level: 'Easy',   emoji: '🟢', score: easyScore,   desc: `${easyResults.filter(r => r.isCorrect).length}/${easyResults.length} correct` },
            { level: 'Medium', emoji: '🟡', score: mediumScore, desc: 'Best transcription score' },
            { level: 'Hard',   emoji: '🔴', score: hardScore,   desc: 'Average across tasks' },
          ].map(({ level, emoji, score, desc }) => (
            <div key={level} className="card p-4 text-center">
              <div className="text-2xl mb-1">{emoji}</div>
              <div className="text-xs font-body font-semibold mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                {level}
              </div>
              <div className="text-3xl font-display font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                {score}<span className="text-sm font-body font-normal">%</span>
              </div>
              <div className="text-xs font-body" style={{ color: 'var(--color-text-secondary)' }}>{desc}</div>
              <div className="progress-bar mt-2">
                <motion.div
                  className="progress-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${score}%` }}
                  transition={{ delay: 1.2, duration: 0.8, ease: 'easeOut' }}
                />
              </div>
            </div>
          ))}
        </motion.div>

        {/* Language set */}
        {languageSet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
            className="card p-4 text-center"
          >
            <p className="text-sm font-body" style={{ color: 'var(--color-text-secondary)' }}>
              Qualified for:{' '}
              <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                {languageSet.name} Transcription Project
              </span>
            </p>
          </motion.div>
        )}

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4 }}
          className="flex flex-col gap-3 pb-8"
        >
          <button
            onClick={() => navigate('/welcome')}
            className="btn-accent text-lg py-4 flex items-center justify-center gap-2"
          >
            See My Rank & Enter the Project →
          </button>
          <button onClick={resetSession} className="btn-secondary text-sm">
            Start Over (New Session)
          </button>
        </motion.div>
      </main>
    </div>
  );
}
