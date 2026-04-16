import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { api } from '../../lib/api';

interface Analytics {
  totalSessions: number;
  completedSessions: number;
  flaggedSessions: number;
  completionRate: number;
  levelDropoff: { started: number; reachedMedium: number; reachedHard: number; completed: number };
  avgScores: { easyScore: number | null; mediumScore: number | null; hardScore: number | null };
  feedbackBreakdown: { feedbackType: string; _count: { feedbackType: number } }[];
}

const FEEDBACK_LABELS: Record<string, { label: string; color: string }> = {
  exact: { label: 'Exact match', color: '#22C55E' },
  no_diacritics: { label: 'No diacritics', color: '#EF4444' },
  partial_diacritics: { label: 'Partial diacritics', color: '#F59E0B' },
  near_miss: { label: 'Near miss', color: '#3B82F6' },
  wrong_order: { label: 'Wrong order', color: '#8B5CF6' },
  wrong: { label: 'Wrong', color: '#6B7280' },
};

export default function AdminAnalytics() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.admin.getAnalytics()
      .then(d => setData(d as Analytics))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64" style={{ color: 'var(--color-text-secondary)' }}>Loading analytics…</div>;
  if (!data) return <div className="p-8" style={{ color: 'var(--color-error)' }}>Failed to load data.</div>;

  const totalFeedback = data.feedbackBreakdown.reduce((s, f) => s + f._count.feedbackType, 0);

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-2xl font-display font-bold mb-6" style={{ color: 'var(--color-text-primary)' }}>Analytics</h1>

      {/* Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Sessions', value: data.totalSessions },
          { label: 'Completion Rate', value: `${data.completionRate}%`, color: '#22C55E' },
          { label: 'Flagged Sessions', value: data.flaggedSessions, color: data.flaggedSessions > 0 ? '#F59E0B' : undefined },
          { label: 'Avg Medium Score', value: data.avgScores.mediumScore ? `${Math.round(data.avgScores.mediumScore)}%` : '—', color: '#F59E0B' },
        ].map(item => (
          <motion.div key={item.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
            <p className="text-xs font-body uppercase tracking-wide mb-1" style={{ color: 'var(--color-text-secondary)' }}>{item.label}</p>
            <p className="text-3xl font-display font-bold" style={{ color: (item as { color?: string }).color ?? 'var(--color-text-primary)' }}>
              {item.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Diacritic accuracy breakdown */}
      <div className="card p-6 mb-8">
        <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>
          Diacritic Accuracy — Feedback Type Breakdown
        </h2>
        <p className="text-sm font-body mb-4" style={{ color: 'var(--color-text-secondary)' }}>
          Distribution of validation results across Medium + Hard submissions
        </p>
        {totalFeedback === 0 ? (
          <p className="text-center py-8 font-body" style={{ color: 'var(--color-text-secondary)' }}>No submission data yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {data.feedbackBreakdown
              .sort((a, b) => b._count.feedbackType - a._count.feedbackType)
              .map(item => {
                const cfg = FEEDBACK_LABELS[item.feedbackType] ?? { label: item.feedbackType, color: '#6B7280' };
                const pct = Math.round((item._count.feedbackType / totalFeedback) * 100);
                return (
                  <div key={item.feedbackType} className="flex items-center gap-3">
                    <div className="w-36 text-sm font-body" style={{ color: 'var(--color-text-secondary)' }}>{cfg.label}</div>
                    <div className="flex-1 progress-bar">
                      <motion.div
                        className="progress-fill"
                        style={{ background: cfg.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                      />
                    </div>
                    <div className="w-16 text-sm text-right" style={{ color: cfg.color, fontWeight: 600 }}>
                      {item._count.feedbackType} ({pct}%)
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Drop-off funnel */}
      <div className="card p-6 mb-8">
        <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Level Drop-off Funnel</h2>
        <div className="flex flex-col gap-4">
          {[
            { label: '🟢 Started', value: data.levelDropoff.started, pct: 100 },
            { label: '🟡 Reached Medium', value: data.levelDropoff.reachedMedium, pct: data.levelDropoff.started > 0 ? Math.round((data.levelDropoff.reachedMedium / data.levelDropoff.started) * 100) : 0 },
            { label: '🔴 Reached Hard', value: data.levelDropoff.reachedHard, pct: data.levelDropoff.started > 0 ? Math.round((data.levelDropoff.reachedHard / data.levelDropoff.started) * 100) : 0 },
            { label: '🏆 Completed', value: data.levelDropoff.completed, pct: data.completionRate },
          ].map(row => (
            <div key={row.label} className="flex items-center gap-4">
              <div className="w-40 text-sm font-body" style={{ color: 'var(--color-text-secondary)' }}>{row.label}</div>
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--color-text-secondary)' }}>
                  <span>{row.value} users</span><span>{row.pct}%</span>
                </div>
                <div className="progress-bar">
                  <motion.div
                    className="progress-fill"
                    initial={{ width: 0 }}
                    animate={{ width: `${row.pct}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Score averages */}
      <div className="card p-6">
        <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Average Scores by Level</h2>
        <div className="grid grid-cols-3 gap-4">
          {[
            { level: 'Easy', key: 'easyScore', color: '#22C55E', desc: 'MCQ recognition score' },
            { level: 'Medium', key: 'mediumScore', color: '#F59E0B', desc: 'Transcription accuracy' },
            { level: 'Hard', key: 'hardScore', color: '#EF4444', desc: 'Advanced task score' },
          ].map(({ level, key, color, desc }) => {
            const score = data.avgScores[key as keyof typeof data.avgScores];
            return (
              <div key={level} className="text-center p-5 rounded-card" style={{ background: 'var(--color-surface-raised)' }}>
                <div className="text-3xl font-display font-bold" style={{ color }}>
                  {score != null ? `${Math.round(score)}%` : '—'}
                </div>
                <div className="text-sm font-display font-semibold mt-1" style={{ color: 'var(--color-text-primary)' }}>{level}</div>
                <div className="text-xs font-body mt-1" style={{ color: 'var(--color-text-secondary)' }}>{desc}</div>
                {score != null && (
                  <div className="progress-bar mt-3">
                    <motion.div
                      className="progress-fill"
                      style={{ background: color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
