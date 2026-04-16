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
import LevelUpOverlay from '../components/LevelUpOverlay';
import ThemeToggle from '../components/ThemeToggle';

const MAX_QUESTIONS = 2;
const REPLAY_LIMIT = 3;

interface Question { questionId: string; audioUrl: string; }
interface ValidationResult {
  score: number; isPassing: boolean; feedbackType: string;
  diff: { word: string; userWord: string; status: string }[];
  correctAnswer: string; message: string;
}

export default function MediumLevel() {
  const navigate = useNavigate();
  const { languageSet, recordAnswer, advanceLevel, setLevel, mediumResults } = useGameStore();

  const [question, setQuestion] = useState<Question | null>(null);
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [mascotState, setMascotState] = useState<MascotState>('idle');
  const [questionNum, setQuestionNum] = useState(1);
  const [totalScore, setTotalScore] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [showFailModal, setShowFailModal] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const startTimeRef = useRef(Date.now());

  const loadQuestion = useCallback(async () => {
    setLoading(true);
    setResult(null);
    setUserInput('');
    setMascotState('idle');
    startTimeRef.current = Date.now();
    try {
      const q = await api.questions.medium();
      setQuestion(q);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadQuestion(); }, [loadQuestion]);

  const insertChar = (char: string) => {
    const ta = textareaRef.current;
    if (!ta) { setUserInput(i => i + char); return; }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newVal = userInput.slice(0, start) + char + userInput.slice(end);
    setUserInput(newVal);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + char.length, start + char.length);
    });
  };

  const handleSubmit = async () => {
    if (!userInput.trim() || !question || submitting) return;
    setSubmitting(true);
    const timeTaken = Date.now() - startTimeRef.current;
    try {
      const res = await api.validate.medium(question.questionId, userInput.trim(), timeTaken);
      setResult(res);
      setMascotState(res.isPassing ? 'celebrating' : 'sad');
      if (res.isPassing) setTotalScore(s => s + Math.round(res.score * 0.25));

      recordAnswer('medium', {
        questionId: question.questionId,
        score: res.score,
        feedbackType: res.feedbackType,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (questionNum < MAX_QUESTIONS) {
      setQuestionNum(n => n + 1);
      loadQuestion();
    } else {
      const allResults = mediumResults;
      const passed = allResults.some(r => (r.score ?? 0) >= 50) || (result?.isPassing ?? false);
      if (passed) {
        advanceLevel();
        setLevel('hard');
        setShowLevelUp(true);
      } else if (retryCount < 1) {
        setShowFailModal(true);
      } else {
        // Second failure — still advance per spec (medium is gating)
        setShowFailModal(true);
      }
    }
  };

  const handleRetry = () => {
    setRetryCount(c => c + 1);
    setShowFailModal(false);
    setQuestionNum(1);
    loadQuestion();
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      <AnimatePresence>{showLevelUp && <LevelUpOverlay nextLevel="hard" onDone={() => navigate('/level/hard')} />}</AnimatePresence>

      <header className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3 flex-wrap" style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
        <LevelBadge level="medium" questionIndex={questionNum} totalQuestions={MAX_QUESTIONS} score={totalScore} />
        <div className="ml-auto"><ThemeToggle /></div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 flex flex-col gap-5">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full animate-spin" style={{ border: '3px solid var(--color-border)', borderTopColor: 'var(--color-primary)' }} />
          </div>
        ) : question && (
          <motion.div key={questionNum} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-5">
            {/* Audio */}
            <AudioPlayer audioUrl={question.audioUrl} replayLimit={REPLAY_LIMIT} autoPlay />

            {/* Input or result */}
            <AnimatePresence mode="wait">
              {!result ? (
                <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-4">
                  <div className="card p-5">
                    <label className="block text-sm font-body font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>
                      Type the transcription you heard
                    </label>
                    <textarea
                      ref={textareaRef}
                      value={userInput}
                      onChange={e => setUserInput(e.target.value)}
                      placeholder="Start typing here… use the keyboard below for special characters"
                      rows={4}
                      maxLength={300}
                      className="input-field input-mono w-full"
                      style={{ resize: 'vertical' }}
                      aria-label="Transcription input"
                    />
                    <div className="flex justify-between mt-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      <span>Use tone marks: à á è é ì í ò ó ù ú ọ ẹ ṣ</span>
                      <span>{userInput.length} / 300</span>
                    </div>
                  </div>

                  <DiacriticKeyboard
                    languageCode={languageSet?.code ?? 'yo'}
                    onInsert={insertChar}
                  />

                  <button
                    onClick={handleSubmit}
                    disabled={!userInput.trim() || submitting}
                    className="btn-primary flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <><span className="animate-spin">⟳</span> Checking...</>
                    ) : 'Submit Transcription'}
                  </button>
                </motion.div>
              ) : (
                <motion.div key="result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                  <div className="card p-5">
                    <WordDiffDisplay
                      diff={result.diff as { word: string; userWord: string; status: 'correct' | 'diacritic_missing' | 'wrong' }[]}
                      userInput={userInput}
                      correctAnswer={result.correctAnswer}
                      message={result.message}
                      score={result.score}
                    />
                  </div>
                  <button onClick={handleNext} className="btn-primary">
                    {questionNum < MAX_QUESTIONS ? 'Next Question →' : 'See Results →'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      {/* Mascot */}
      <div className="fixed bottom-4 right-4 pointer-events-none z-30">
        <Mascot state={mascotState} size="sm" />
      </div>

      {/* Fail modal */}
      <AnimatePresence>
        {showFailModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              className="card p-8 max-w-sm w-full text-center"
            >
              <Mascot state="sad" size="md" className="mx-auto mb-4" />
              <h3 className="text-xl font-display font-bold mb-2">Keep practising</h3>
              <p className="text-sm font-body mb-6" style={{ color: 'var(--color-text-secondary)' }}>
                You need at least 50% on one question to proceed. Consider reviewing the instructions or trying again.
              </p>
              <div className="flex flex-col gap-3">
                {retryCount < 1 && (
                  <button onClick={handleRetry} className="btn-primary w-full">Try Again (1 retry left)</button>
                )}
                <button onClick={() => navigate('/onboarding')} className="btn-secondary w-full">Review Instructions</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
