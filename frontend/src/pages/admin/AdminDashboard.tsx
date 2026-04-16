import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { api } from '../../lib/api';

interface Analytics {
  totalSessions: number;
  completedSessions: number;
  flaggedSessions: number;
  completionRate: number;
  levelDropoff: { started: number; reachedMedium: number; reachedHard: number; completed: number };
  avgScores: { easyScore: number | null; mediumScore: number | null; hardScore: number | null; totalScore: number | null };
  recentSessions: { id: string; currentLevel: string; completedAt: string | null; startedAt: string; badge: string | null; isFlaggedForReview: boolean; accessCode: { code: string } }[];
}

function KpiCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
      <p className="text-xs font-body uppercase tracking-wide mb-1" style={{ color: 'var(--color-text-secondary)' }}>{label}</p>
      <p className="text-3xl font-display font-bold" style={{ color: color ?? 'var(--color-text-primary)' }}>{value}</p>
      {sub && <p className="text-xs font-body mt-1" style={{ color: 'var(--color-text-secondary)' }}>{sub}</p>}
    </motion.div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.admin.getAnalytics()
      .then(d => setData(d as Analytics))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64" style={{ color: 'var(--color-text-secondary)' }}>Loading dashboard…</div>;
  if (!data) return <div className="p-8" style={{ color: 'var(--color-error)' }}>Failed to load analytics.</div>;

  const dropoff = data.levelDropoff;

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-2xl font-display font-bold mb-6" style={{ color: 'var(--color-text-primary)' }}>Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard label="Total Sessions" value={data.totalSessions} />
        <KpiCard label="Completed" value={data.completedSessions} sub={`${data.completionRate}% rate`} color="var(--color-success)" />
        <KpiCard label="Flagged" value={data.flaggedSessions} sub="Low Hard score" color={data.flaggedSessions > 0 ? 'var(--color-warning)' : undefined} />
        <KpiCard label="Avg Total Score" value={data.avgScores.totalScore ? `${Math.round(data.avgScores.totalScore)}` : '—'} sub="pts across completions" color="var(--color-accent)" />
      </div>

      {/* Level dropoff funnel */}
      <div className="card p-6 mb-8">
        <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Completion Funnel</h2>
        <div className="flex flex-col gap-3">
          {[
            { label: 'Started', value: dropoff.started, color: '#6B7280' },
            { label: 'Reached Medium', value: dropoff.reachedMedium, color: '#F59E0B' },
            { label: 'Reached Hard', value: dropoff.reachedHard, color: '#EF4444' },
            { label: 'Completed', value: dropoff.completed, color: '#22C55E' },
          ].map(row => {
            const pct = dropoff.started > 0 ? (row.value / dropoff.started) * 100 : 0;
            return (
              <div key={row.label} className="flex items-center gap-3">
                <div className="w-28 text-sm font-body" style={{ color: 'var(--color-text-secondary)' }}>{row.label}</div>
                <div className="flex-1 progress-bar">
                  <motion.div
                    className="progress-fill"
                    style={{ background: row.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
                <div className="w-12 text-sm font-bold text-right" style={{ color: row.color }}>{row.value}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Avg scores */}
      <div className="card p-6 mb-8">
        <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Average Scores (completions)</h2>
        <div className="grid grid-cols-3 gap-4">
          {[
            { level: 'Easy', score: data.avgScores.easyScore, color: '#22C55E' },
            { level: 'Medium', score: data.avgScores.mediumScore, color: '#F59E0B' },
            { level: 'Hard', score: data.avgScores.hardScore, color: '#EF4444' },
          ].map(({ level, score, color }) => (
            <div key={level} className="text-center p-4 rounded-card" style={{ background: 'var(--color-surface-raised)' }}>
              <div className="text-2xl font-display font-bold" style={{ color }}>
                {score != null ? `${Math.round(score)}%` : '—'}
              </div>
              <div className="text-sm font-body mt-1" style={{ color: 'var(--color-text-secondary)' }}>{level}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent sessions */}
      <div className="card p-6">
        <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Recent Sessions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-body">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {['Code', 'Level', 'Badge', 'Started', 'Status'].map(h => (
                  <th key={h} className="text-left pb-2 pr-4 font-semibold text-xs uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.recentSessions.slice(0, 15).map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td className="py-2 pr-4 font-mono">{s.accessCode?.code}</td>
                  <td className="py-2 pr-4 capitalize">{s.currentLevel}</td>
                  <td className="py-2 pr-4">{s.badge ?? '—'}</td>
                  <td className="py-2 pr-4 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    {new Date(s.startedAt).toLocaleDateString()}
                  </td>
                  <td className="py-2">
                    <span
                      className="px-2 py-0.5 rounded-pill text-xs font-semibold"
                      style={{
                        background: s.completedAt ? 'rgba(34,197,94,0.12)' : s.isFlaggedForReview ? 'rgba(239,68,68,0.10)' : 'rgba(107,114,128,0.10)',
                        color: s.completedAt ? '#16A34A' : s.isFlaggedForReview ? '#DC2626' : 'var(--color-text-secondary)',
                      }}
                    >
                      {s.completedAt ? 'Complete' : s.isFlaggedForReview ? 'Flagged' : 'In Progress'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.recentSessions.length === 0 && (
            <p className="text-center py-8 font-body" style={{ color: 'var(--color-text-secondary)' }}>No sessions yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
