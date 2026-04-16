import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../lib/api';
import { useGameStore } from '../store/gameStore';
import AudioPlayer from '../components/AudioPlayer';
import DiacriticKeyboard from '../components/DiacriticKeyboard';
import WordDiffDisplay from '../components/WordDiffDisplay';
import Mascot, { MascotState } from '../components/Mascot';
import LevelBadge from '../components/LevelBadge';
import ThemeToggle from '../components/ThemeToggle';

const MAX_QUESTIONS = 2;

interface HardQuestion {
  questionId: string;
  audioUrl: string;
  subMode: 'full' | 'gap_fill' | 'correction';
  durationSeconds: number | null;
  template?: {
    template: string;
    gaps?: { index: number; answer: string }[];
    errors?: { start: number; end: number; correct: string }[];
  };
}

interface HardResult {
  score: number; feedbackType: string;
  diff: unknown[]; correctAnswer: string; message: string; isFlagged: boolean;
}

// ─── Sub-mode: Full Transcription ────────────────────────────────────────────
function FullTranscription({ onSubmit, languageCode }: { onSubmit: (val: string) => void; languageCode: string }) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertChar = (char: string) => {
    const ta = textareaRef.current;
    if (!ta) { setValue(v => v + char); return; }
    const s = ta.selectionStart, e = ta.selectionEnd;
    const next = value.slice(0, s) + char + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(s + char.length, s + char.length); });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-5">
        <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>
          Full transcription — type everything you hear
        </label>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="Type the complete transcription with all tone marks…"
          rows={5}
          maxLength={500}
          className="input-field input-mono w-full"
        />
        <div className="text-right text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
          {value.length} / 500
        </div>
      </div>
      <DiacriticKeyboard languageCode={languageCode} onInsert={insertChar} />
      <button onClick={() => value.trim() && onSubmit(value.trim())} disabled={!value.trim()} className="btn-primary">
        Submit Transcription
      </button>
    </div>
  );
}

// ─── Sub-mode: Gap Fill ───────────────────────────────────────────────────────
function GapFill({
  template,
  gaps,
  onSubmit,
  languageCode,
}: {
  template: string;
  gaps: { index: number; answer: string }[];
  onSubmit: (answers: string[]) => void;
  languageCode: string;
}) {
  const [answers, setAnswers] = useState<string[]>(gaps.map(() => ''));
  const [focusedGap, setFocusedGap] = useState<number | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const insertChar = (char: string) => {
    if (focusedGap === null) return;
    const inp = inputRefs.current[focusedGap];
    if (!inp) { setAnswers(a => { const n = [...a]; n[focusedGap] += char; return n; }); return; }
    const s = inp.selectionStart ?? 0, e = inp.selectionEnd ?? 0;
    const cur = answers[focusedGap];
    const next = cur.slice(0, s) + char + cur.slice(e);
    setAnswers(a => { const n = [...a]; n[focusedGap] = next; return n; });
    requestAnimationFrame(() => { inp.focus(); inp.setSelectionRange(s + char.length, s + char.length); });
  };

  // Parse template to render inline inputs
  const parts = template.split('[BLANK]');

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-5">
        <p className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text-primary)' }}>
          Fill in the blanks based on the audio
        </p>
        <div
          className="p-4 rounded-btn text-base leading-loose font-mono"
          style={{ background: 'var(--color-surface-raised)', fontFamily: 'JetBrains Mono, monospace' }}
        >
          {parts.map((part, i) => (
            <span key={i}>
              {part}
              {i < gaps.length && (
                <input
                  ref={el => { inputRefs.current[i] = el; }}
                  value={answers[i]}
                  onChange={e => setAnswers(a => { const n = [...a]; n[i] = e.target.value; return n; })}
                  onFocus={() => setFocusedGap(i)}
                  placeholder="___"
                  className="inline-block text-center font-mono border-b-2 bg-transparent outline-none mx-1"
                  style={{
                    width: Math.max(80, (answers[i].length || 5) * 11),
                    borderColor: focusedGap === i ? 'var(--color-primary)' : 'var(--color-border)',
                    fontFamily: 'JetBrains Mono, monospace',
                    color: 'var(--color-text-primary)',
                  }}
                />
              )}
            </span>
          ))}
        </div>
      </div>
      <DiacriticKeyboard languageCode={languageCode} onInsert={insertChar} />
      <button
        onClick={() => onSubmit(answers)}
        disabled={answers.some(a => !a.trim())}
        className="btn-primary"
      >
        Submit Answers
      </button>
    </div>
  );
}

// ─── Sub-mode: Correction ─────────────────────────────────────────────────────
function CorrectionTask({
  template,
  errors,
  onSubmit,
  languageCode,
}: {
  template: string;
  errors: { start: number; end: number; correct: string }[];
  onSubmit: (corrected: string) => void;
  languageCode: string;
}) {
  const [value, setValue] = useState(template);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertChar = (char: string) => {
    const ta = textareaRef.current;
    if (!ta) { setValue(v => v + char); return; }
    const s = ta.selectionStart, e = ta.selectionEnd;
    const next = value.slice(0, s) + char + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(s + char.length, s + char.length); });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-5">
        <p className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>
          Correct the errors in the transcript below
        </p>
        <div
          className="text-xs mb-3 p-2 rounded-btn"
          style={{ background: 'rgba(245,158,11,0.12)', color: '#92400E', border: '1px solid #F59E0B' }}
        >
          Errors have been highlighted. Edit the text directly to correct them.
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          rows={5}
          className="input-field input-mono w-full"
          style={{ color: 'var(--color-text-primary)' }}
        />
        {errors.length > 0 && (
          <p className="text-xs mt-2" style={{ color: 'var(--color-text-secondary)' }}>
            Original errors were in: {errors.map(e => `"${template.slice(e.start, e.end)}"`).join(', ')}
          </p>
        )}
      </div>
      <DiacriticKeyboard languageCode={languageCode} onInsert={insertChar} />
      <button onClick={() => value.trim() && onSubmit(value.trim())} disabled={!value.trim()} className="btn-primary">
        Submit Correction
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function HardLevel() {
  const navigate = useNavigate();
  const { languageSet, recordAnswer, setLevel } = useGameStore();

  const [question, setQuestion] = useState<HardQuestion | null>(null);
  const [result, setResult] = useState<HardResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mascotState, setMascotState] = useState<MascotState>('idle');
  const [questionNum, setQuestionNum] = useState(1);
  const [totalScore, setTotalScore] = useState(0);
  const [bothAttempted, setBothAttempted] = useState(false);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const startTimeRef = useRef(Date.now());

  const loadQuestion = useCallback(async () => {
    setLoading(true);
    setResult(null);
    setMascotState('idle');
    startTimeRef.current = Date.now();
    try {
      const q = await api.questions.hard();
      setQuestion(q);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadQuestion(); }, [loadQuestion]);

  const handleSubmit = async (userInput: string | string[]) => {
    if (!question || submitting) return;
    setSubmitting(true);
    const timeTaken = Date.now() - startTimeRef.current;
    try {
      const res = await api.validate.hard(question.questionId, question.subMode, userInput, timeTaken);
      setResult(res);
      setMascotState(res.score >= 50 ? 'celebrating' : res.score >= 25 ? 'questioning' : 'sad');
      setTotalScore(s => s + res.score);
      setAttemptedCount(c => c + 1);
      recordAnswer('hard', { questionId: question.questionId, score: res.score, feedbackType: res.feedbackType });
      if (questionNum >= MAX_QUESTIONS) setBothAttempted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (questionNum < MAX_QUESTIONS) {
      setQuestionNum(n => n + 1);
      loadQuestion();
    } else {
      setLevel('summary');
      navigate('/summary');
    }
  };

  const subModeLabel: Record<string, string> = {
    full: '📝 Full Transcription',
    gap_fill: '🔲 Gap Fill',
    correction: '✏️ Error Correction',
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      <header className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3 flex-wrap" style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
        <LevelBadge level="hard" questionIndex={questionNum} totalQuestions={MAX_QUESTIONS} score={totalScore} />
        <div className="ml-auto"><ThemeToggle /></div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 flex flex-col gap-5">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-10 h-10 animate-spin rounded-full" style={{ border: '3px solid var(--color-border)', borderTopColor: 'var(--color-primary)' }} />
          </div>
        ) : question && (
          <motion.div key={questionNum} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-5">
            {/* Sub-mode badge */}
            <div className="flex items-center gap-2">
              <span
                className="text-sm font-body px-3 py-1 rounded-pill font-semibold"
                style={{ background: 'rgba(239,68,68,0.10)', color: '#DC2626', border: '1px solid rgba(239,68,68,0.25)' }}
              >
                {subModeLabel[question.subMode]}
              </span>
            </div>

            <AudioPlayer audioUrl={question.audioUrl} autoPlay />

            <AnimatePresence mode="wait">
              {!result ? (
                <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {submitting ? (
                    <div className="text-center py-8" style={{ color: 'var(--color-text-secondary)' }}>
                      <div className="animate-spin text-4xl mb-3">⟳</div>
                      <p className="font-body">Checking your transcription…</p>
                    </div>
                  ) : question.subMode === 'full' ? (
                    <FullTranscription
                      onSubmit={v => handleSubmit(v)}
                      languageCode={languageSet?.code ?? 'yo'}
                    />
                  ) : question.subMode === 'gap_fill' && question.template ? (
                    <GapFill
                      template={question.template.template}
                      gaps={question.template.gaps ?? []}
                      onSubmit={answers => handleSubmit(answers)}
                      languageCode={languageSet?.code ?? 'yo'}
                    />
                  ) : question.subMode === 'correction' && question.template ? (
                    <CorrectionTask
                      template={question.template.template}
                      errors={question.template.errors ?? []}
                      onSubmit={v => handleSubmit(v)}
                      languageCode={languageSet?.code ?? 'yo'}
                    />
                  ) : (
                    <FullTranscription onSubmit={v => handleSubmit(v)} languageCode={languageSet?.code ?? 'yo'} />
                  )}
                </motion.div>
              ) : (
                <motion.div key="result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                  {result.isFlagged && (
                    <div className="p-3 rounded-btn text-sm" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid #EF4444', color: '#DC2626' }}>
                      ⚠️ This response has been flagged for admin review.
                    </div>
                  )}
                  <div className="card p-5">
                    <WordDiffDisplay
                      diff={result.diff as { word: string; userWord: string; status: 'correct' | 'diacritic_missing' | 'wrong' }[]}
                      userInput=""
                      correctAnswer={result.correctAnswer}
                      message={result.message}
                      score={result.score}
                    />
                  </div>
                  <button onClick={handleNext} className="btn-primary">
                    {questionNum < MAX_QUESTIONS ? 'Next Question →' : bothAttempted ? '🏁 View My Results →' : 'Next Question →'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Hard level note */}
            {!result && (
              <p className="text-xs text-center font-body" style={{ color: 'var(--color-text-secondary)' }}>
                Both questions must be attempted. Your score is recorded for review.
              </p>
            )}
          </motion.div>
        )}
      </main>

      <div className="fixed bottom-4 right-4 pointer-events-none z-30">
        <Mascot state={mascotState} size="sm" />
      </div>
    </div>
  );
}
