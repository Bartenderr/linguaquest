import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../lib/api';
import { useGameStore } from '../store/gameStore';
import Mascot from '../components/Mascot';
import ThemeToggle from '../components/ThemeToggle';

type ErrorCode = 'INVALID_CODE' | 'EXPIRED_CODE' | 'MAX_USES_REACHED' | 'RATE_LIMITED' | null;

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CODE: 'This code is not valid. Please check and try again.',
  EXPIRED_CODE: 'This access code has expired. Please contact your project coordinator.',
  MAX_USES_REACHED: 'This access code has reached its usage limit. Please contact your project coordinator.',
  RATE_LIMITED: 'Too many attempts. Please wait 15 minutes before trying again.',
};

export default function Landing() {
  const navigate = useNavigate();
  const { setSession } = useGameStore();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ErrorCode>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const data = await api.auth.validateCode(code.trim());
      setSession({
        sessionId: data.sessionId,
        sessionToken: data.sessionToken,
        languageSet: data.languageSet,
      });
      navigate('/onboarding');
    } catch (err: unknown) {
      const e = err as { body?: { error?: string } };
      setError((e?.body?.error ?? 'INVALID_CODE') as ErrorCode);
    } finally {
      setLoading(false);
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    setCode(val);
    if (error) setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-display font-bold" style={{ color: 'var(--color-primary)' }}>
            Lingua<span style={{ color: 'var(--color-accent)' }}>Quest</span>
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left — mascot + tagline */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="flex flex-col items-center lg:items-start gap-6 text-center lg:text-left"
          >
            <Mascot state="idle" size="lg" />

            <div>
              <h1 className="text-4xl lg:text-5xl font-display font-bold leading-tight mb-3" style={{ color: 'var(--color-text-primary)' }}>
                Master the art of<br />
                <span style={{ color: 'var(--color-primary)' }}>tonal transcription.</span>
              </h1>
              <p className="text-lg font-body" style={{ color: 'var(--color-text-secondary)' }}>
                A gamified qualification challenge for language contributors. Three levels. One goal — precision.
              </p>
            </div>

            {/* Feature pills */}
            <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
              {['🎵 Listen & Transcribe', '✍️ Diacritic Mastery', '🏆 Earn Your Badge'].map(f => (
                <span
                  key={f}
                  className="text-sm font-body px-3 py-1.5 rounded-pill"
                  style={{ background: 'var(--color-surface-raised)', color: 'var(--color-text-secondary)', border: '1px solid var(--color-border)' }}
                >
                  {f}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Right — access code form */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
          >
            <div className="card p-8 max-w-md mx-auto lg:mx-0 lg:ml-auto">
              <h2 className="text-2xl font-display font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                Enter Access Code
              </h2>
              <p className="text-sm font-body mb-6" style={{ color: 'var(--color-text-secondary)' }}>
                You should have received a code from your project coordinator.
              </p>

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-4">
                  <label className="block text-sm font-body font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>
                    Access Code
                  </label>
                  <input
                    ref={inputRef}
                    type="text"
                    value={code}
                    onChange={handleCodeChange}
                    placeholder="e.g. DEMO2024"
                    className="input-field input-mono text-center text-lg tracking-widest uppercase"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={12}
                    aria-label="Access code"
                    aria-describedby={error ? 'code-error' : undefined}
                    aria-invalid={!!error}
                  />
                  {error && (
                    <motion.p
                      id="code-error"
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-sm mt-2"
                      style={{ color: 'var(--color-error)' }}
                    >
                      {ERROR_MESSAGES[error as string] ?? 'Something went wrong. Please try again.'}
                    </motion.p>
                  )}
                </div>

                <motion.button
                  type="submit"
                  disabled={!code.trim() || loading}
                  whileHover={code.trim() && !loading ? { scale: 1.02 } : {}}
                  whileTap={code.trim() && !loading ? { scale: 0.98 } : {}}
                  className="btn-primary w-full text-base flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83" />
                      </svg>
                      Verifying...
                    </>
                  ) : (
                    <>Begin Challenge →</>
                  )}
                </motion.button>
              </form>

              <div className="mt-6 pt-5" style={{ borderTop: '1px solid var(--color-border)' }}>
                <p className="text-xs text-center font-body" style={{ color: 'var(--color-text-secondary)' }}>
                  Demo codes: <code className="font-mono">DEMO2024</code> · <code className="font-mono">TESTCODE</code>
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-xs font-body" style={{ color: 'var(--color-text-secondary)' }}>
        LinguaQuest v1.0 — Preserving language through precision
      </footer>
    </div>
  );
}
