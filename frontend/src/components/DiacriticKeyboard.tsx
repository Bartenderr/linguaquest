import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DiacriticKeyboardProps {
  languageCode?: string;
  onInsert: (char: string) => void;
}

const LANGUAGE_CHARS: Record<string, string[]> = {
  yo: ['à', 'á', 'è', 'é', 'ì', 'í', 'ò', 'ó', 'ù', 'ú', 'ọ', 'Ọ', 'ẹ', 'Ẹ', 'ṣ', 'Ṣ', 'n̄'],
  ig: ['à', 'á', 'è', 'é', 'ị', 'Ị', 'ọ', 'Ọ', 'ụ', 'Ụ', 'n̄'],
  ha: ['à', 'á', 'â', 'è', 'é', 'ò', 'ó'],
};

export default function DiacriticKeyboard({ languageCode = 'yo', onInsert }: DiacriticKeyboardProps) {
  const [isOpen, setIsOpen] = useState(true);
  const chars = LANGUAGE_CHARS[languageCode] ?? LANGUAGE_CHARS.yo;

  return (
    <div className="w-full">
      <button
        onClick={() => setIsOpen(o => !o)}
        className="flex items-center gap-2 text-sm font-body mb-2 transition-colors"
        style={{ color: 'var(--color-primary)', fontWeight: 600 }}
        aria-expanded={isOpen}
      >
        <span className="text-base">{isOpen ? '⌨️' : '⌨️'}</span>
        {isOpen ? 'Hide' : 'Show'} diacritic keyboard
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
          ▾
        </motion.span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div
              className="p-3 rounded-card flex flex-wrap gap-2"
              style={{ background: 'var(--color-surface-raised)', border: '1px solid var(--color-border)' }}
            >
              {chars.map((char, i) => (
                <motion.button
                  key={`${char}-${i}`}
                  onClick={() => onInsert(char)}
                  whileHover={{ scale: 1.1, y: -2 }}
                  whileTap={{ scale: 0.9 }}
                  className="min-w-[44px] h-11 px-2 rounded-btn font-mono text-sm font-semibold transition-all"
                  style={{
                    background: 'var(--color-surface)',
                    border: '1.5px solid var(--color-border)',
                    color: 'var(--color-text-primary)',
                    fontFamily: 'JetBrains Mono, monospace',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                  }}
                  aria-label={`Insert ${char}`}
                  title={char}
                >
                  {char}
                </motion.button>
              ))}
              <div
                className="w-full text-xs mt-1"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                Click a character to insert it at cursor position
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
