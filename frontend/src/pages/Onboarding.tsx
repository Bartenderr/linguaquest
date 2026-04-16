import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { api } from '../lib/api';
import Mascot, { MascotState } from '../components/Mascot';
import ThemeToggle from '../components/ThemeToggle';

interface Section {
  title: string;
  text: string;
  mascotState: MascotState;
  visual?: React.ReactNode;
}

function DiacriticExample() {
  return (
    <div className="grid grid-cols-2 gap-3 my-3">
      {[
        { word: 'ọba', meaning: 'king', correct: true },
        { word: 'oba', meaning: 'ambiguous', correct: false },
        { word: 'àgbàdo', meaning: 'corn/maize', correct: true },
        { word: 'agbado', meaning: 'incorrect', correct: false },
      ].map((ex) => (
        <div
          key={ex.word}
          className="p-3 rounded-btn text-center"
          style={{
            background: ex.correct ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.08)',
            border: `1.5px solid ${ex.correct ? '#22C55E' : '#EF4444'}`,
          }}
        >
          <div className="font-mono text-lg font-bold" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
            {ex.word}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            {ex.correct ? '✅' : '❌'} "{ex.meaning}"
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Onboarding() {
  const navigate = useNavigate();
  const { languageSet, setLevel } = useGameStore();
  const [sectionIndex, setSectionIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const typeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const sections: Section[] = [
    {
      title: 'Welcome to LinguaQuest!',
      text: `Hi there! I'm Ọ̀rọ̀, your guide through this language challenge. Before you access the main transcription project, you'll need to pass three skill levels designed to sharpen your accuracy with tonal language. This takes about 10–15 minutes. Let's get you ready!`,
      mascotState: 'talking',
    },
    {
      title: 'Why diacritics matter',
      text: `In languages like Yoruba, tone marks are not decoration — they ARE the language. The word "ọba" (with underdot and no accent) means "king." Miss a mark, and you've said something else entirely. Every accent, underdot, and tone marker must be precise. Let's look at some examples:`,
      mascotState: 'talking',
      visual: <DiacriticExample />,
    },
    {
      title: 'Three levels of challenge',
      text: `🟢 Level 1 — Easy: Hear audio. Pick the correct transcription from 4 options. Tests recognition.\n\n🟡 Level 2 — Medium: Hear audio. Type the full transcription yourself with correct diacritics. Tests production.\n\n🔴 Level 3 — Hard: Longer audio, gap fill, and error correction tasks. Tests mastery.`,
      mascotState: 'questioning',
    },
    {
      title: 'Transcription rules',
      text: `These are the rules used in the real project — follow them here too:\n\n✏️ Type EXACTLY what you hear. No corrections, no interpretation, no added words.\n\n🔇 Skip word fillers — do NOT transcribe "Err", "Umm", "Erm".\n\n🔕 Inaudible words? Omit them silently. Never type [inaudible].\n\n🔢 Numbers & dates in notation — write "2008", not "two thousand and eight"; "mg/dl" not "milligrams per decilitre".\n\n✒️ Use punctuation symbols — write , not "comma"; . not "full stop".\n\n🇬🇧 British spelling preferred where alternatives exist.`,
      mascotState: 'talking',
    },
    {
      title: 'What you need to do',
      text: `Pass at least 1 of 3 Easy questions to move to Medium. Pass at least 1 of 2 Medium questions to move to Hard. Hard must be attempted — your score goes into your final badge. The diacritic keyboard panel will appear for Medium and Hard to help you type special characters. Ready? Let's go!`,
      mascotState: 'celebrating',
    },
  ];

  const currentSection = sections[sectionIndex];

  const typeText = useCallback((text: string) => {
    setDisplayedText('');
    setIsTyping(true);
    setIsDone(false);
    let i = 0;
    const step = () => {
      i++;
      setDisplayedText(text.slice(0, i));
      if (i < text.length) {
        typeTimerRef.current = setTimeout(step, 18);
      } else {
        setIsTyping(false);
        setIsDone(true);
      }
    };
    typeTimerRef.current = setTimeout(step, 60);
  }, []);

  useEffect(() => {
    typeText(currentSection.text);
    return () => { if (typeTimerRef.current) clearTimeout(typeTimerRef.current); };
  }, [sectionIndex, currentSection.text, typeText]);

  // Attempt to play instruction audio
  useEffect(() => {
    if (languageSet?.instructionAudioUrl) {
      audioRef.current = new Audio(languageSet.instructionAudioUrl);
      audioRef.current.play().catch(() => {}); // Graceful failure
    }
    return () => { audioRef.current?.pause(); };
  }, [sectionIndex, languageSet]);

  const skipTyping = () => {
    if (typeTimerRef.current) clearTimeout(typeTimerRef.current);
    setDisplayedText(currentSection.text);
    setIsTyping(false);
    setIsDone(true);
  };

  const handleNext = () => {
    if (sectionIndex < sections.length - 1) {
      setSectionIndex(i => i + 1);
    }
  };

  const handleRestart = () => {
    setSectionIndex(0);
  };

  const handleStart = async () => {
    try {
      await api.session.updateLevel('easy');
    } catch {}
    setLevel('easy');
    navigate('/level/easy');
  };

  const isFinalSection = sectionIndex === sections.length - 1;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: 'var(--color-bg)' }}
    >
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-xl font-display font-bold" style={{ color: 'var(--color-primary)' }}>
          Lingua<span style={{ color: 'var(--color-accent)' }}>Quest</span>
        </span>
        <ThemeToggle />
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-5 gap-8 items-start">

          {/* Left — mascot */}
          <div className="md:col-span-2 flex flex-col items-center gap-4">
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 18 }}
            >
              <Mascot state={currentSection.mascotState} size="lg" />
            </motion.div>
            <p className="text-sm font-body text-center" style={{ color: 'var(--color-text-secondary)' }}>
              Your guide, Ọ̀rọ̀
            </p>
          </div>

          {/* Right — speech bubble + controls */}
          <div className="md:col-span-3 flex flex-col gap-5">
            {/* Speech bubble */}
            <motion.div
              key={sectionIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35 }}
              className="card p-6 relative"
              style={{ minHeight: 220 }}
            >
              {/* Bubble arrow (desktop) */}
              <div
                className="hidden md:block absolute -left-3 top-10 w-4 h-4 rotate-45"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRight: 'none', borderTop: 'none' }}
              />

              <h3 className="text-lg font-display font-bold mb-3" style={{ color: 'var(--color-primary)' }}>
                {currentSection.title}
              </h3>

              <div
                className="text-sm font-body leading-relaxed whitespace-pre-line cursor-pointer"
                style={{ color: 'var(--color-text-primary)', minHeight: 80 }}
                onClick={isTyping ? skipTyping : undefined}
              >
                {displayedText}
                {isTyping && <span className="typewriter-cursor" aria-hidden="true" />}
              </div>

              {currentSection.visual && isDone && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
                  {currentSection.visual}
                </motion.div>
              )}

              {isTyping && (
                <button
                  onClick={skipTyping}
                  className="absolute bottom-4 right-4 text-xs font-body"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  Skip ▶
                </button>
              )}
            </motion.div>

            {/* Progress dots */}
            <div className="flex items-center justify-center gap-2">
              {sections.map((_, i) => (
                <button
                  key={i}
                  onClick={() => !isTyping && setSectionIndex(i)}
                  className="rounded-full transition-all"
                  style={{
                    width: i === sectionIndex ? 24 : 8,
                    height: 8,
                    background: i === sectionIndex ? 'var(--color-primary)' : 'var(--color-border)',
                  }}
                  aria-label={`Go to section ${i + 1}`}
                />
              ))}
            </div>

            {/* Navigation buttons */}
            <AnimatePresence mode="wait">
              {isFinalSection && isDone ? (
                <motion.div
                  key="final"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <button onClick={handleRestart} className="btn-secondary flex-1 flex items-center justify-center gap-2">
                    🔄 Go Over Again
                  </button>
                  <button onClick={handleStart} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    ✅ I'm Ready, Let's Go!
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="next"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-end"
                >
                  <button
                    onClick={isDone ? handleNext : skipTyping}
                    className="btn-primary flex items-center gap-2"
                    disabled={isFinalSection}
                  >
                    {isTyping ? 'Skip →' : 'Next →'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
