import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';

interface Code {
  id: string;
  code: string;
  type: string;
  maxUses: number | null;
  useCount: number;
  isRevoked: boolean;
  expiresAt: string | null;
  createdAt: string;
  languageSet: { name: string };
  _count: { sessions: number };
}
interface LangSet { id: string; name: string; }

export default function AdminCodes() {
  const [codes, setCodes] = useState<Code[]>([]);
  const [langSets, setLangSets] = useState<LangSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGenerate, setShowGenerate] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genMsg, setGenMsg] = useState('');
  const [form, setForm] = useState({
    count: '1', languageSetId: '', type: 'multi_use', maxUses: '100', expiresAt: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [codesData, langData] = await Promise.all([api.admin.getCodes(), api.admin.getLanguageSets()]);
      setCodes(codesData as Code[]);
      setLangSets(langData);
      if (langData.length && !form.languageSetId) setForm(f => ({ ...f, languageSetId: langData[0].id }));
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setGenMsg('');
    try {
      const res = await api.admin.generateCodes({
        count: parseInt(form.count),
        languageSetId: form.languageSetId,
        type: form.type,
        maxUses: form.type === 'multi_use' ? parseInt(form.maxUses) : 1,
        expiresAt: form.expiresAt || undefined,
      });
      const generated = (res.codes as Code[]);
      setGenMsg(`✅ Generated ${generated.length} code${generated.length !== 1 ? 's' : ''}`);
      load();
    } catch { setGenMsg('Failed to generate codes.'); }
    finally { setGenerating(false); }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke this code? Existing sessions will still be valid.')) return;
    await api.admin.revokeCode(id);
    setCodes(prev => prev.map(c => c.id === id ? { ...c, isRevoked: true } : c));
  };

  const exportCsv = () => {
    const rows = codes.filter(c => !c.isRevoked).map(c =>
      [c.code, c.languageSet?.name, c.type, c.useCount, c.maxUses ?? 'unlimited', c.expiresAt ?? 'never'].join(',')
    );
    const csv = ['Code,Language,Type,Uses,MaxUses,Expires', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'linguaquest-codes.csv'; a.click();
  };

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-display font-bold" style={{ color: 'var(--color-text-primary)' }}>Access Codes</h1>
        <div className="flex gap-3">
          <button onClick={exportCsv} className="btn-secondary text-sm px-4 py-2">Export CSV</button>
          <button onClick={() => setShowGenerate(s => !s)} className="btn-primary text-sm px-4 py-2">+ Generate Codes</button>
        </div>
      </div>

      {/* Generate form */}
      <AnimatePresence>
        {showGenerate && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden mb-6">
            <div className="card p-6">
              <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Generate Codes</h2>
              <form onSubmit={handleGenerate} className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Count (max 500)</label>
                  <input type="number" min={1} max={500} value={form.count}
                    onChange={e => setForm(f => ({ ...f, count: e.target.value }))}
                    className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Language Set</label>
                  <select value={form.languageSetId} onChange={e => setForm(f => ({ ...f, languageSetId: e.target.value }))} className="input-field">
                    {langSets.map(ls => <option key={ls.id} value={ls.id}>{ls.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Type</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="input-field">
                    <option value="multi_use">Multi-use</option>
                    <option value="single_use">Single-use</option>
                  </select>
                </div>
                {form.type === 'multi_use' && (
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Max Uses</label>
                    <input type="number" min={1} value={form.maxUses}
                      onChange={e => setForm(f => ({ ...f, maxUses: e.target.value }))}
                      className="input-field" />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Expiry Date (optional)</label>
                  <input type="date" value={form.expiresAt}
                    onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))}
                    className="input-field" />
                </div>
                <div className="col-span-2">
                  {genMsg && <p className="text-sm mb-3" style={{ color: genMsg.startsWith('✅') ? 'var(--color-success)' : 'var(--color-error)' }}>{genMsg}</p>}
                  <div className="flex gap-3">
                    <button type="submit" disabled={generating} className="btn-primary">{generating ? 'Generating…' : 'Generate'}</button>
                    <button type="button" onClick={() => setShowGenerate(false)} className="btn-secondary">Cancel</button>
                  </div>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Codes table */}
      {loading ? (
        <div className="text-center py-12" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm font-body">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-raised)' }}>
                {['Code', 'Language', 'Type', 'Uses', 'Expires', 'Status', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {codes.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td className="px-4 py-3 font-mono font-bold" style={{ letterSpacing: '0.1em' }}>{c.code}</td>
                  <td className="px-4 py-3">{c.languageSet?.name}</td>
                  <td className="px-4 py-3 capitalize text-xs" style={{ color: 'var(--color-text-secondary)' }}>{c.type.replace('_', ' ')}</td>
                  <td className="px-4 py-3">{c.useCount} / {c.maxUses ?? '∞'}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-pill text-xs font-semibold"
                      style={{
                        background: c.isRevoked ? 'rgba(239,68,68,0.10)' : 'rgba(34,197,94,0.12)',
                        color: c.isRevoked ? '#DC2626' : '#16A34A',
                      }}>
                      {c.isRevoked ? 'Revoked' : 'Active'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {!c.isRevoked && (
                      <button onClick={() => handleRevoke(c.id)}
                        className="text-xs px-2 py-1 rounded-btn"
                        style={{ background: 'rgba(239,68,68,0.08)', color: '#DC2626', border: '1px solid rgba(239,68,68,0.2)' }}>
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {codes.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12" style={{ color: 'var(--color-text-secondary)' }}>No codes yet. Generate some above.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
