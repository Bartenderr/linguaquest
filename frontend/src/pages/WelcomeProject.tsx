import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { getRankFromScore, getNextRank, getPointsToNextRank, RANKS, type RankConfig } from '../lib/rankUtils';
import Confetti from '../components/Confetti';
import ThemeToggle from '../components/ThemeToggle';

// ─── Animated number counter ─────────────────────────────────────────────────
function Counter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    const start = performance.now();
    const dur = 1400;
    const tick = (now: number) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * target));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target]);
  return <>{val}{suffix}</>;
}

// ─── Rank ladder row ──────────────────────────────────────────────────────────
function RankRow({ rank, isUser, isUnlocked }: { rank: RankConfig; isUser: boolean; isUnlocked: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center gap-3 p-3 rounded-btn transition-all"
      style={{
        background: isUser ? rank.bg : isUnlocked ? 'rgba(255,255,255,0.04)' : 'transparent',
        border: isUser ? `1.5px solid ${rank.border}` : '1.5px solid transparent',
        opacity: isUnlocked ? 1 : 0.4,
      }}
    >
      {/* Emoji + label */}
      <span className="text-2xl w-8 text-center flex-shrink-0">{rank.emoji}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="text-sm font-display font-bold"
            style={{ color: isUser ? rank.color : 'var(--color-text-primary)' }}
          >
            {rank.label}
          </span>
          {isUser && (
            <span
              className="text-xs px-2 py-0.5 rounded-pill font-bold"
              style={{ background: rank.color, color: '#fff' }}
            >
              YOU ARE HERE
            </span>
          )}
        </div>
        <p className="text-xs font-body truncate" style={{ color: 'var(--color-text-secondary)' }}>
          {rank.taskPool}
        </p>
      </div>
      {/* Score range */}
      <span className="text-xs font-body flex-shrink-0" style={{ color: 'var(--color-text-secondary)' }}>
        {rank.minScore}–{rank.maxScore} pts
      </span>
      {/* Multiplier */}
      <span
        className="text-sm font-display font-bold flex-shrink-0 w-16 text-right"
        style={{ color: isUnlocked ? rank.color : 'var(--color-text-secondary)' }}
      >
        {rank.earningsLabel}
      </span>
    </motion.div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function WelcomeProject() {
  const { totalScore, badge, languageSet, resetSession } = useGameStore();
  const [showConfetti, setShowConfetti] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [mainUrl] = useState(() => sessionStorage.getItem('mainProjectUrl') ?? '#');

  const rank = getRankFromScore(totalScore);
  const nextRank = getNextRank(rank.tier);
  const pointsToNext = getPointsToNextRank(totalScore, rank.tier);
  const progressPct = nextRank
    ? Math.round(((totalScore - rank.minScore) / (nextRank.minScore - rank.minScore)) * 100)
    : 100;

  useEffect(() => {
    const t1 = setTimeout(() => setRevealed(true), 300);
    const t2 = setTimeout(() => setShowConfetti(true), 600);
    const t3 = setTimeout(() => setShowConfetti(false), 4500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  const handleEnter = () => {
    if (mainUrl && mainUrl !== '#') window.location.href = mainUrl;
    else alert('Main project URL not configured. Set MAIN_PROJECT_URL in backend/.env');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      <Confetti active={showConfetti} />

      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-xl font-display font-bold" style={{ color: 'var(--color-primary)' }}>
          Lingua<span style={{ color: 'var(--color-accent)' }}>Quest</span>
        </span>
        <ThemeToggle />
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 flex flex-col gap-8">

        {/* ── Welcome hero ─────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="text-5xl mb-3">🎉</div>
          <h1 className="text-3xl md:text-4xl font-display font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
            Welcome to the Main Project
          </h1>
          <p className="text-lg font-body" style={{ color: 'var(--color-text-secondary)' }}>
            {languageSet?.name ?? 'Yoruba'} Transcription Project — you're now qualified to contribute
          </p>
        </motion.div>

        {/* ── Rank reveal card ─────────────────────────────────────── */}
        <AnimatePresence>
          {revealed && (
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 16, delay: 0.15 }}
              className="card p-6 text-center relative overflow-hidden"
            >
              {/* Background glow */}
              <div
                className="absolute inset-0 opacity-5 pointer-events-none"
                style={{ background: `radial-gradient(circle at 50% 30%, ${rank.color}, transparent 70%)` }}
              />

              <div className="relative">
                <motion.div
                  initial={{ scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.3 }}
                  className="text-7xl mb-3"
                >
                  {rank.emoji}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <p className="text-sm font-body uppercase tracking-widest mb-1" style={{ color: 'var(--color-text-secondary)' }}>
                    Your Rank
                  </p>
                  <h2 className="text-4xl font-display font-bold mb-1" style={{ color: rank.color }}>
                    {rank.label}
                  </h2>
                  <p className="text-base font-body mb-4" style={{ color: 'var(--color-text-secondary)' }}>
                    {rank.description}
                  </p>

                  {/* Score + multiplier */}
                  <div className="flex items-center justify-center gap-6 mb-5 flex-wrap">
                    <div className="text-center">
                      <div className="text-3xl font-display font-bold" style={{ color: 'var(--color-accent)' }}>
                        <Counter target={totalScore} />
                        <span className="text-base font-body font-normal ml-1" style={{ color: 'var(--color-text-secondary)' }}>pts</span>
                      </div>
                      <div className="text-xs font-body mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>Total score</div>
                    </div>
                    <div className="w-px h-10" style={{ background: 'var(--color-border)' }} />
                    <div className="text-center">
                      <div className="text-3xl font-display font-bold" style={{ color: rank.color }}>
                        {rank.earningsLabel}
                      </div>
                      <div className="text-xs font-body mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>Earnings rate</div>
                    </div>
                    <div className="w-px h-10" style={{ background: 'var(--color-border)' }} />
                    <div className="text-center">
                      <div className="text-3xl font-display font-bold" style={{ color: 'var(--color-primary)' }}>
                        {rank.taskPool.split(' ')[0]}
                      </div>
                      <div className="text-xs font-body mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>Task access</div>
                    </div>
                  </div>

                  {/* Perks */}
                  <div className="flex flex-wrap gap-2 justify-center">
                    {rank.perks.map(perk => (
                      <span
                        key={perk}
                        className="text-xs font-body px-3 py-1 rounded-pill"
                        style={{ background: rank.bg, color: rank.color, border: `1px solid ${rank.border}` }}
                      >
                        ✓ {perk}
                      </span>
                    ))}
                  </div>
                </motion.div>

                {/* Progress to next rank */}
                {nextRank && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="mt-5 pt-5"
                    style={{ borderTop: '1px solid var(--color-border)' }}
                  >
                    <div className="flex justify-between text-xs font-body mb-2">
                      <span style={{ color: rank.color, fontWeight: 600 }}>{rank.label}</span>
                      <span style={{ color: 'var(--color-text-secondary)' }}>
                        {pointsToNext} pts to {nextRank.emoji} {nextRank.label}
                      </span>
                      <span style={{ color: nextRank.color, fontWeight: 600 }}>{nextRank.label}</span>
                    </div>
                    <div className="progress-bar">
                      <motion.div
                        className="progress-fill"
                        style={{ background: `linear-gradient(90deg, ${rank.color}, ${nextRank.color})` }}
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ duration: 1, delay: 1, ease: 'easeOut' }}
                      />
                    </div>
                    <p className="text-xs font-body mt-2 text-center" style={{ color: 'var(--color-text-secondary)' }}>
                      Improve your accuracy in the main project to level up and unlock{' '}
                      <span style={{ color: nextRank.color, fontWeight: 600 }}>{nextRank.earningsLabel}</span> earnings
                    </p>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── How earnings work ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card p-6"
        >
          <h3 className="text-lg font-display font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>
            💰 How earnings & ranking work
          </h3>
          <p className="text-sm font-body mb-4" style={{ color: 'var(--color-text-secondary)' }}>
            Your rank is <strong>dynamic</strong> — it updates based on your ongoing accuracy in the main project.
            The better you get, the higher your rank, the more you earn per task.
          </p>

          {/* Rank ladder */}
          <div className="flex flex-col gap-1">
            {[...RANKS].reverse().map((r, i) => (
              <motion.div
                key={r.tier}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.06 }}
              >
                <RankRow
                  rank={r}
                  isUser={r.tier === rank.tier}
                  isUnlocked={totalScore >= r.minScore}
                />
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── What happens next ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="card p-6"
        >
          <h3 className="text-lg font-display font-bold mb-4" style={{ color: 'var(--color-text-primary)' }}>
            📋 What happens next
          </h3>
          <div className="flex flex-col gap-4">
            {[
              {
                step: '01',
                title: 'Enter the project workspace',
                desc: 'You\'ll be redirected to the transcription platform where tasks are assigned based on your rank.',
                color: 'var(--color-primary)',
              },
              {
                step: '02',
                title: 'Complete tasks, earn points',
                desc: 'Every accepted transcription earns you points. Accuracy determines your rank progression — more precise = higher rank = more earnings.',
                color: 'var(--color-accent)',
              },
              {
                step: '03',
                title: 'Level up your rank',
                desc: `You're currently a ${rank.label}. Keep your accuracy above ${nextRank ? nextRank.minScore : 95}% to reach ${nextRank ? nextRank.label : 'the top'} and unlock ${nextRank ? nextRank.earningsLabel + ' earnings' : 'elite status'}.`,
                color: rank.color,
              },
            ].map(item => (
              <div key={item.step} className="flex gap-4">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-display font-bold text-sm"
                  style={{ background: item.color, color: '#fff' }}
                >
                  {item.step}
                </div>
                <div>
                  <p className="font-body font-semibold text-sm mb-0.5" style={{ color: 'var(--color-text-primary)' }}>
                    {item.title}
                  </p>
                  <p className="font-body text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* ── CTA ───────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex flex-col gap-3 pb-8"
        >
          <button
            onClick={handleEnter}
            className="btn-accent text-lg py-4 flex items-center justify-center gap-2"
          >
            {rank.emoji} Enter the Main Project →
          </button>
          <p className="text-xs text-center font-body" style={{ color: 'var(--color-text-secondary)' }}>
            Your rank <strong style={{ color: rank.color }}>{rank.label}</strong> · {rank.earningsLabel} · {rank.taskPool}
          </p>
          <button
            onClick={resetSession}
            className="btn-secondary text-sm"
          >
            Start a new session
          </button>
        </motion.div>
      </main>
    </div>
  );
}
