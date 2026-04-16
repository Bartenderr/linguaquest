import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../../lib/api';
import ThemeToggle from '../../components/ThemeToggle';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totp, setTotp] = useState('');
  const [needTotp, setNeedTotp] = useState(false);
  const [totpSetup, setTotpSetup] = useState<{ qrCode: string; secret: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.auth.adminLogin(email, password, totp || undefined);
      if (res.totpSetupRequired && res.totpSetupData) {
        setTotpSetup(res.totpSetupData);
        setNeedTotp(true);
      } else if (res.success) {
        navigate('/admin/dashboard');
      }
    } catch (err: unknown) {
      const e = err as { body?: { error?: string } };
      const code = e?.body?.error;
      if (code === 'TOTP_REQUIRED') { setNeedTotp(true); setError(''); }
      else if (code === 'INVALID_TOTP') setError('Invalid authenticator code. Try again.');
      else setError('Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4" style={{ background: 'var(--color-bg)' }}>
      <div className="absolute top-4 right-4"><ThemeToggle /></div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-8 w-full max-w-md"
      >
        <h1 className="text-2xl font-display font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>
          Admin Login
        </h1>
        <p className="text-sm font-body mb-6" style={{ color: 'var(--color-text-secondary)' }}>
          LinguaQuest Administration
        </p>

        {totpSetup && (
          <div className="mb-6 p-4 rounded-card text-center" style={{ background: 'var(--color-surface-raised)', border: '1px solid var(--color-border)' }}>
            <p className="text-sm font-body font-semibold mb-3" style={{ color: 'var(--color-text-primary)' }}>
              Scan this QR code with your authenticator app
            </p>
            <img src={totpSetup.qrCode} alt="TOTP QR Code" className="mx-auto rounded-btn mb-2" style={{ width: 160, height: 160 }} />
            <p className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>
              Secret: {totpSetup.secret}
            </p>
            <p className="text-xs font-body mt-2" style={{ color: 'var(--color-text-secondary)' }}>
              Then enter the 6-digit code below
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!needTotp ? (
            <>
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="admin@linguaquest.local"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input-field"
                  placeholder="••••••••"
                  required
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                Authenticator Code
              </label>
              <input
                type="text"
                value={totp}
                onChange={e => setTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="input-field input-mono text-center text-2xl tracking-widest"
                placeholder="000000"
                maxLength={6}
                autoFocus
              />
            </div>
          )}

          {error && (
            <p className="text-sm" style={{ color: 'var(--color-error)' }}>{error}</p>
          )}

          <button type="submit" disabled={loading} className="btn-primary flex items-center justify-center gap-2">
            {loading ? <span className="animate-spin">⟳</span> : null}
            {needTotp ? 'Verify Code' : 'Sign In'}
          </button>

          {needTotp && (
            <button type="button" onClick={() => { setNeedTotp(false); setTotp(''); }} className="btn-secondary text-sm">
              ← Back
            </button>
          )}
        </form>

        <p className="text-xs text-center mt-6 font-body" style={{ color: 'var(--color-text-secondary)' }}>
          Default: admin@linguaquest.local / Admin1234!
        </p>
      </motion.div>
    </div>
  );
}
