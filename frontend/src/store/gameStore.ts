import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { LanguageSet } from '../lib/api';

export type Level = 'onboarding' | 'easy' | 'medium' | 'hard' | 'summary';
export type Badge = 'bronze' | 'silver' | 'gold' | 'diamond' | null;

export interface QuestionResult {
  questionId: string;
  isCorrect?: boolean;
  score?: number;
  feedbackType?: string;
}

interface GameStore {
  // Session
  sessionId: string | null;
  sessionToken: string | null;
  languageSet: LanguageSet | null;

  // Progress
  currentLevel: Level;
  easyResults: QuestionResult[];
  mediumResults: QuestionResult[];
  hardResults: QuestionResult[];

  // Scores
  totalScore: number;
  badge: Badge;

  // Actions
  setSession: (session: { sessionId: string; sessionToken: string; languageSet: LanguageSet }) => void;
  recordAnswer: (level: 'easy' | 'medium' | 'hard', result: QuestionResult) => void;
  advanceLevel: () => void;
  setLevel: (level: Level) => void;
  setBadge: (badge: Badge) => void;
  setTotalScore: (score: number) => void;
  resetSession: () => void;
}

const LEVEL_ORDER: Level[] = ['onboarding', 'easy', 'medium', 'hard', 'summary'];

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      sessionId: null,
      sessionToken: null,
      languageSet: null,
      currentLevel: 'onboarding',
      easyResults: [],
      mediumResults: [],
      hardResults: [],
      totalScore: 0,
      badge: null,

      setSession: ({ sessionId, sessionToken, languageSet }) => {
        sessionStorage.setItem('sessionToken', sessionToken);
        sessionStorage.setItem('sessionId', sessionId);
        set({ sessionId, sessionToken, languageSet });
      },

      recordAnswer: (level, result) => {
        set(state => {
          const key = `${level}Results` as 'easyResults' | 'mediumResults' | 'hardResults';
          return { [key]: [...state[key], result] };
        });
      },

      advanceLevel: () => {
        const { currentLevel } = get();
        const idx = LEVEL_ORDER.indexOf(currentLevel);
        if (idx < LEVEL_ORDER.length - 1) {
          set({ currentLevel: LEVEL_ORDER[idx + 1] });
        }
      },

      setLevel: (level) => set({ currentLevel: level }),

      setBadge: (badge) => set({ badge }),

      setTotalScore: (totalScore) => set({ totalScore }),

      resetSession: () => {
        sessionStorage.removeItem('sessionToken');
        sessionStorage.removeItem('sessionId');
        set({
          sessionId: null,
          sessionToken: null,
          languageSet: null,
          currentLevel: 'onboarding',
          easyResults: [],
          mediumResults: [],
          hardResults: [],
          totalScore: 0,
          badge: null,
        });
      },
    }),
    {
      name: 'linguaquest-session',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
