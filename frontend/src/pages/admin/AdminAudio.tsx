import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';
import DiacriticKeyboard from '../../components/DiacriticKeyboard';

interface AudioItem {
  id: string;
  level: string;
  subMode: string | null;
  fileUrl: string;
  isActive: boolean;
  difficulty: number;
  tags: string;
  transcript: { correctTranscript: string } | null;
  distractors: { text: string }[];
  languageSet: { name: string };
}

interface LangSet { id: string; name: string; code: string; }

export default function AdminAudio() {
  const [items, setItems] = useState<AudioItem[]>([]);
  const [langSets, setLangSets] = useState<LangSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [filter, setFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);
  const [transcriptVal, setTranscriptVal] = useState('');
  const [formData, setFormData] = useState({
    languageSetId: '', level: 'easy', subMode: '', difficulty: '3',
    distractors: ['', '', ''], tags: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [audioData, langData] = await Promise.all([api.admin.getAudio(), api.admin.getLanguageSets()]);
      setItems(audioData as AudioItem[]);
      setLangSets(langData);
      if (langData.length && !formData.languageSetId) {
        setFormData(d => ({ ...d, languageSetId: langData[0].id }));
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const insertChar = (char: string) => {
    const ta = transcriptRef.current;
    if (!ta) { setTranscriptVal(v => v + char); return; }
    const s = ta.selectionStart, e = ta.selectionEnd;
    const next = transcriptVal.slice(0, s) + char + transcriptVal.slice(e);
    setTranscriptVal(next);
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(s + char.length, s + char.length); });
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileRef.current?.files?.[0]) { setUploadMsg('Please select an audio file.'); return; }
    setUploading(true);
    setUploadMsg('');
    try {
      const fd = new FormData();
      fd.append('audio', fileRef.current.files[0]);
      fd.append('languageSetId', formData.languageSetId);
      fd.append('level', formData.level);
      fd.append('correctTranscript', transcriptVal);
      fd.append('difficulty', formData.difficulty);
      fd.append('tags', formData.tags);
      if (formData.level === 'hard' && formData.subMode) fd.append('subMode', formData.subMode);
      if (formData.level === 'easy') {
        formData.distractors.forEach((d, i) => fd.append(`distractors[${i}]`, d));
      }
      await api.admin.uploadAudio(fd);
      setUploadMsg('✅ Audio uploaded successfully!');
      setTranscriptVal('');
      setShowUpload(false);
      load();
    } catch { setUploadMsg('Upload failed. Check file and form fields.'); }
    finally { setUploading(false); }
  };

  const handleToggle = async (id: string, current: boolean) => {
    await api.admin.toggleAudio(id, !current);
    setItems(prev => prev.map(i => i.id === id ? { ...i, isActive: !current } : i));
  };

  const filtered = filter === 'all' ? items : items.filter(i => i.level === filter);

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-display font-bold" style={{ color: 'var(--color-text-primary)' }}>Audio Pool</h1>
        <div className="flex items-center gap-3">
          {(['all', 'easy', 'medium', 'hard'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1.5 rounded-pill text-sm font-body capitalize transition-all"
              style={{
                background: filter === f ? 'var(--color-primary)' : 'var(--color-surface-raised)',
                color: filter === f ? 'white' : 'var(--color-text-secondary)',
                border: '1px solid var(--color-border)',
              }}
            >
              {f}
            </button>
          ))}
          <button onClick={() => setShowUpload(s => !s)} className="btn-primary text-sm px-4 py-2">
            + Upload Audio
          </button>
        </div>
      </div>

      {/* Upload form */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-6"
          >
            <div className="card p-6">
              <h2 className="text-lg font-display font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Upload Audio</h2>
              <form onSubmit={handleUpload} className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Language Set</label>
                    <select
                      value={formData.languageSetId}
                      onChange={e => setFormData(d => ({ ...d, languageSetId: e.target.value }))}
                      className="input-field"
                      required
                    >
                      {langSets.map(ls => <option key={ls.id} value={ls.id}>{ls.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Level</label>
                    <select
                      value={formData.level}
                      onChange={e => setFormData(d => ({ ...d, level: e.target.value }))}
                      className="input-field"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                  {formData.level === 'hard' && (
                    <div>
                      <label className="block text-sm font-semibold mb-1.5">Sub-mode</label>
                      <select
                        value={formData.subMode}
                        onChange={e => setFormData(d => ({ ...d, subMode: e.target.value }))}
                        className="input-field"
                      >
                        <option value="">Select…</option>
                        <option value="full">Full Transcription</option>
                        <option value="gap_fill">Gap Fill</option>
                        <option value="correction">Correction Task</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Difficulty (1–5)</label>
                    <input
                      type="number" min={1} max={5}
                      value={formData.difficulty}
                      onChange={e => setFormData(d => ({ ...d, difficulty: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Tags (comma-separated)</label>
                    <input
                      type="text"
                      value={formData.tags}
                      onChange={e => setFormData(d => ({ ...d, tags: e.target.value }))}
                      placeholder="greetings, food, proverbs"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">Audio File (MP3/WAV/OGG, max 15MB)</label>
                  <input ref={fileRef} type="file" accept="audio/mpeg,audio/wav,audio/ogg" className="input-field" required />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">Correct Transcript</label>
                  <textarea
                    ref={transcriptRef}
                    value={transcriptVal}
                    onChange={e => setTranscriptVal(e.target.value)}
                    placeholder="Type the exact correct transcription including all diacritics…"
                    rows={3}
                    className="input-field input-mono w-full"
                    required
                  />
                  <DiacriticKeyboard languageCode={langSets.find(l => l.id === formData.languageSetId)?.code ?? 'yo'} onInsert={insertChar} />
                </div>

                {formData.level === 'easy' && (
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold">Distractor Options (3 required)</label>
                    {formData.distractors.map((d, i) => (
                      <input
                        key={i}
                        value={d}
                        onChange={e => setFormData(fd => {
                          const ds = [...fd.distractors]; ds[i] = e.target.value; return { ...fd, distractors: ds };
                        })}
                        placeholder={`Distractor ${i + 1}`}
                        className="input-field input-mono"
                        required
                      />
                    ))}
                  </div>
                )}

                {uploadMsg && (
                  <p className="text-sm" style={{ color: uploadMsg.startsWith('✅') ? 'var(--color-success)' : 'var(--color-error)' }}>
                    {uploadMsg}
                  </p>
                )}

                <div className="flex gap-3">
                  <button type="submit" disabled={uploading} className="btn-primary">
                    {uploading ? 'Uploading…' : 'Upload'}
                  </button>
                  <button type="button" onClick={() => setShowUpload(false)} className="btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Audio table */}
      {loading ? (
        <div className="text-center py-12" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm font-body">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-raised)' }}>
                {['Language', 'Level', 'Sub-mode', 'Transcript', 'Tags', 'Active', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td className="px-4 py-3">{item.languageSet?.name}</td>
                  <td className="px-4 py-3 capitalize">{item.level}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>{item.subMode ?? '—'}</td>
                  <td className="px-4 py-3 max-w-xs truncate font-mono text-xs" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                    {item.transcript?.correctTranscript ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    {JSON.parse(item.tags || '[]').join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-pill text-xs font-semibold"
                      style={{
                        background: item.isActive ? 'rgba(34,197,94,0.12)' : 'rgba(107,114,128,0.1)',
                        color: item.isActive ? '#16A34A' : 'var(--color-text-secondary)',
                      }}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggle(item.id, item.isActive)}
                      className="text-xs px-2 py-1 rounded-btn transition-all"
                      style={{ background: 'var(--color-surface-raised)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}
                    >
                      {item.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12" style={{ color: 'var(--color-text-secondary)' }}>No audio items yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
