import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../lib/api';
import { useGameStore } from '../store/gameStore';
import AudioPlayer from '../components/AudioPlayer';
import AnswerCard, { CardState } from '../components/AnswerCard';
import Mascot, { MascotState } from '../components/Mascot';
import LevelBadge from '../components/LevelBadge';
import LevelUpOverlay from '../components/LevelUpOverlay';
import Confetti from '../components/Confetti';
import ThemeToggle from '../components/ThemeToggle';

const MAX_QUESTIONS = 3;

interface Question {
  questionId: string;
  audioUrl: string;
  options: { id: string; text: string }[];
}

interface CardStates {
  [id: string]: CardState;
}

export default function EasyLevel() {
  const navigate = useNavigate();
  const { recordAnswer, advanceLevel, setLevel, easyResults } = useGameStore();

  const [question, setQuestion] = useState<Question | null>(null);
  const [cardStates, setCardStates] = useState<CardStates>({});
  const [answered, setAnswered] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [mascotState, setMascotState] = useState<MascotState>('idle');
  const [score, setScore] = useState(0);
  const [questionNum, setQuestionNum] = useState(1);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [showFailModal, setShowFailModal] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const startTimeRef = useRef(Date.now());

  const loadQuestion = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setAnswered(false);
    setExplanation('');
    setCardStates({});
    setMascotState('idle');
    startTimeRef.current = Date.now();
    try {
      const q = await api.questions.easy();
      setQuestion(q);
      setCardStates(Object.fromEntries(q.options.map(o => [o.id, 'idle' as CardState])));
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadQuestion(); }, [loadQuestion]);

  const handleSelect = async (optionId: string) => {
    if (answered || !question) return;
    setAnswered(true);

    // Optimistic state: mark selected
    setCardStates(prev => ({ ...prev, [optionId]: 'selected' }));

    const timeTaken = Date.now() - startTimeRef.current;

    try {
      const result = await api.validate.easy(question.questionId, optionId, timeTaken);

      const newStates: CardStates = {};
      question.options.forEach(o => {
        if (o.id === result.correctOptionId) newStates[o.id] = 'correct';
        else if (o.id === optionId && !result.isCorrect) newStates[o.id] = 'incorrect';
        else newStates[o.id] = 'idle';
      });
      setCardStates(newStates);

      if (result.isCorrect) {
        setScore(s => s + result.points);
        setMascotState('celebrating');
        setShowConfetti(true);
        setTimeout(() => { setShowConfetti(false); }, 3000);
      } else {
        setMascotState('sad');
      }

      setExplanation(result.explanation);
      recordAnswer('easy', {
        questionId: question.questionId,
        isCorrect: result.isCorrect,
        score: result.isCorrect ? 100 : 0,
      });

      // Auto advance after 3s
      setTimeout(() => {
        setMascotState('idle');
        if (questionNum < MAX_QUESTIONS) {
          setQuestionNum(n => n + 1);
          loadQuestion();
        } else {
          // Check results
          const allResults = [...easyResults, { questionId: question.questionId, isCorrect: result.isCorrect }];
          const correctCount = allResults.filter(r => r.isCorrect).length;
          if (correctCount === 0) {
            setShowFailModal(true);
          } else {
            advanceLevel();
            setLevel('medium');
            setShowLevelUp(true);
          }
        }
      }, 3000);
    } catch {
      setAnswered(false);
      setCardStates(prev => ({ ...prev, [optionId]: 'idle' }));
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg)' }}>
      <AnimatePresence>{showLevelUp && <LevelUpOverlay nextLevel="medium" onDone={() => navigate('/level/medium')} />}</AnimatePresence>
      <Confetti active={showConfetti} />

      {/* Header */}
      <header className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3 flex-wrap" style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)' }}>
        <LevelBadge level="easy" questionIndex={questionNum} totalQuestions={MAX_QUESTIONS} score={score} />
        <div className="ml-auto"><ThemeToggle /></div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 flex flex-col gap-5">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
              <div className="w-10 h-10 rounded-full animate-spin" style={{ border: '3px solid var(--color-border)', borderTopColor: 'var(--color-primary)' }} />
            </motion.div>
          </div>
        ) : loadError ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <p style={{ color: 'var(--color-error)' }}>Failed to load question.</p>
            <button onClick={loadQuestion} className="btn-primary">Try Again</button>
          </div>
        ) : question && (
          <motion.div key={questionNum} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-5">
            {/* Audio */}
            <AudioPlayer audioUrl={question.audioUrl} autoPlay />

            {/* Instructions */}
            <p className="text-sm font-body text-center" style={{ color: 'var(--color-text-secondary)' }}>
              Which transcription matches the audio you just heard?
            </p>

            {/* Answer cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {question.options.map(opt => (
                <AnswerCard
                  key={opt.id}
                  text={opt.text}
                  state={cardStates[opt.id] ?? 'idle'}
                  onClick={() => handleSelect(opt.id)}
                  disabled={answered}
                />
              ))}
            </div>

            {/* Explanation */}
            <AnimatePresence>
              {explanation && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-card text-sm font-body"
                  style={{
                    background: mascotState === 'celebrating' ? 'rgba(34,197,94,0.10)' : 'rgba(239,68,68,0.08)',
                    border: `1px solid ${mascotState === 'celebrating' ? '#22C55E' : '#EF4444'}`,
                    color: 'var(--color-text-primary)',
                  }}
                >
                  {explanation}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      {/* Compact mascot in corner */}
      <div className="fixed bottom-4 right-4 pointer-events-none z-30">
        <Mascot state={mascotState} size="sm" />
      </div>

      {/* Fail modal */}
      <AnimatePresence>
        {showFailModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="card p-8 max-w-sm w-full text-center"
            >
              <Mascot state="sad" size="md" className="mx-auto mb-4" />
              <h3 className="text-xl font-display font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
                Let's review first
              </h3>
              <p className="text-sm font-body mb-6" style={{ color: 'var(--color-text-secondary)' }}>
                It seems the instructions might help before continuing. Let's go through them together.
              </p>
              <button onClick={() => navigate('/onboarding')} className="btn-primary w-full">
                Back to Instructions
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
