/**
 * LinguaQuest Diacritic Validation Engine
 * Validates user transcriptions against correct answers with language-aware scoring.
 */

export type FeedbackType =
  | 'exact'
  | 'no_diacritics'
  | 'partial_diacritics'
  | 'near_miss'
  | 'wrong_order'
  | 'wrong';

export interface WordDiff {
  word: string;       // correct word
  userWord: string;   // what user typed
  status: 'correct' | 'diacritic_missing' | 'wrong';
}

export interface ValidationResult {
  score: number;
  isPassing: boolean;
  feedbackType: FeedbackType;
  diff: WordDiff[];
  correctAnswer: string;
  message: string;
}

// ─────────────────────────────────────────────
// Unicode diacritic stripping
// ─────────────────────────────────────────────

const UNDERDOT_MAP: Record<string, string> = {
  ọ: 'o', Ọ: 'O',
  ẹ: 'e', Ẹ: 'E',
  ṣ: 's', Ṣ: 'S',
  // Igbo
  ị: 'i', Ị: 'I',
  ụ: 'u', Ụ: 'U',
};

export function stripDiacritics(text: string): string {
  // First replace underdot characters (not covered by NFD+combining mark removal)
  let result = text;
  for (const [diacritic, base] of Object.entries(UNDERDOT_MAP)) {
    result = result.split(diacritic).join(base);
  }
  // Then decompose and strip combining marks (tone marks: acute, grave, macron, etc.)
  return result.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// ─────────────────────────────────────────────
// Levenshtein distance
// ─────────────────────────────────────────────

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

// ─────────────────────────────────────────────
// Diacritic coverage score for a single word
// ─────────────────────────────────────────────

function wordDiacriticScore(correct: string, user: string): number {
  const correctNFD = correct.normalize('NFD');
  const userNFD = user.normalize('NFD');

  // Extract combining marks from correct answer
  const correctMarks = correctNFD.replace(/[^\u0300-\u036f]/g, '');
  const userMarks = userNFD.replace(/[^\u0300-\u036f]/g, '');

  // Also count underdots
  const correctUnderdots = [...correct].filter(c => UNDERDOT_MAP[c] !== undefined).length;
  const userUnderdots = [...user].filter(c => UNDERDOT_MAP[c] !== undefined).length;

  const totalCorrect = correctMarks.length + correctUnderdots;
  if (totalCorrect === 0) return 1; // No diacritics needed — full score

  const totalMatched = Math.min(userMarks.length, correctMarks.length) +
    Math.min(userUnderdots, correctUnderdots);

  return totalMatched / totalCorrect;
}

// ─────────────────────────────────────────────
// Tokenizer
// ─────────────────────────────────────────────

function tokenize(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

// ─────────────────────────────────────────────
// Main validation function
// ─────────────────────────────────────────────

export function validateTranscript(
  userInput: string,
  correctTranscript: string,
  passingScore: number = 50
): ValidationResult {
  // 1. Normalize both inputs (NFC)
  const userNorm = userInput.trim().normalize('NFC');
  const correctNorm = correctTranscript.trim().normalize('NFC');

  // 2. Exact match
  if (userNorm === correctNorm) {
    return {
      score: 100,
      isPassing: true,
      feedbackType: 'exact',
      diff: tokenize(correctNorm).map(w => ({ word: w, userWord: w, status: 'correct' })),
      correctAnswer: correctNorm,
      message: 'Perfect! Excellent transcription.',
    };
  }

  const userWords = tokenize(userNorm);
  const correctWords = tokenize(correctNorm);

  const userStripped = stripDiacritics(userNorm).toLowerCase();
  const correctStripped = stripDiacritics(correctNorm).toLowerCase();

  // 3. Stripped match (correct words, diacritics missing/wrong)
  if (userStripped === correctStripped) {
    const diff: WordDiff[] = correctWords.map((cw, i) => {
      const uw = userWords[i] ?? '';
      const strippedCw = stripDiacritics(cw).toLowerCase();
      const strippedUw = stripDiacritics(uw).toLowerCase();
      if (cw.normalize('NFD') === uw.normalize('NFD')) return { word: cw, userWord: uw, status: 'correct' };
      if (strippedCw === strippedUw) return { word: cw, userWord: uw, status: 'diacritic_missing' };
      return { word: cw, userWord: uw, status: 'wrong' };
    });

    // Score based on diacritic coverage
    const diacriticScores = correctWords.map((cw, i) => {
      const uw = userWords[i] ?? '';
      const strippedCw = stripDiacritics(cw).toLowerCase();
      const strippedUw = stripDiacritics(uw).toLowerCase();
      if (strippedCw !== strippedUw) return 0;
      return wordDiacriticScore(cw, uw);
    });

    const avgDiacriticCoverage = diacriticScores.reduce((a, b) => a + b, 0) / (diacriticScores.length || 1);

    const hasSomeDiacritics = diacriticScores.some(s => s > 0 && s < 1);
    const hasNoDiacritics = diacriticScores.every(s => s === 0);

    const score = hasNoDiacritics ? 60 : Math.round(60 + avgDiacriticCoverage * 40);
    const feedbackType: FeedbackType = hasNoDiacritics ? 'no_diacritics' : hasSomeDiacritics ? 'partial_diacritics' : 'partial_diacritics';

    const message = hasNoDiacritics
      ? 'Great work! Remember to include tonal marks — they change the meaning of words completely.'
      : 'Almost there! Some tonal marks are missing or incorrect. Pay close attention to accent marks and underdot letters.';

    return {
      score,
      isPassing: score >= passingScore,
      feedbackType,
      diff,
      correctAnswer: correctNorm,
      message,
    };
  }

  // 4. Wrong word order: sort words and compare stripped
  const userWordsSorted = [...userStripped.split(/\s+/)].sort().join(' ');
  const correctWordsSorted = [...correctStripped.split(/\s+/)].sort().join(' ');
  if (userWordsSorted === correctWordsSorted) {
    const diff: WordDiff[] = correctWords.map((cw, i) => ({
      word: cw,
      userWord: userWords[i] ?? '',
      status: 'wrong',
    }));
    return {
      score: 40,
      isPassing: 40 >= passingScore,
      feedbackType: 'wrong_order',
      diff,
      correctAnswer: correctNorm,
      message: 'The words are right, but the order matters in this language. Pay attention to word order.',
    };
  }

  // 5. Word-level comparison with Levenshtein
  const maxLen = Math.max(userWords.length, correctWords.length);
  const diff: WordDiff[] = [];
  let totalWordScore = 0;

  for (let i = 0; i < maxLen; i++) {
    const cw = correctWords[i] ?? '';
    const uw = userWords[i] ?? '';
    const strippedCw = stripDiacritics(cw).toLowerCase();
    const strippedUw = stripDiacritics(uw).toLowerCase();

    if (cw.normalize('NFD') === uw.normalize('NFD')) {
      diff.push({ word: cw, userWord: uw, status: 'correct' });
      totalWordScore += 1;
    } else if (strippedCw === strippedUw) {
      diff.push({ word: cw, userWord: uw, status: 'diacritic_missing' });
      totalWordScore += wordDiacriticScore(cw, uw);
    } else {
      const dist = levenshtein(strippedUw, strippedCw);
      const maxWordLen = Math.max(strippedCw.length, strippedUw.length) || 1;
      const similarity = Math.max(0, 1 - dist / maxWordLen);
      diff.push({ word: cw, userWord: uw, status: 'wrong' });
      totalWordScore += similarity * 0.5; // Partial credit for near-misses
    }
  }

  const avgWordScore = totalWordScore / (maxLen || 1);
  const score = Math.round(avgWordScore * 100);

  let feedbackType: FeedbackType = 'wrong';
  let message = 'This transcription needs more work. Listen carefully and try again.';

  if (score >= 70) {
    feedbackType = 'near_miss';
    message = 'Very close! A few words or tone marks need correction.';
  } else if (score >= 40) {
    feedbackType = 'near_miss';
    message = 'Some words are correct but others need attention. Focus on the highlighted differences.';
  } else {
    feedbackType = 'wrong';
    message = 'This transcription needs more work. Review the instructions and listen carefully.';
  }

  return {
    score,
    isPassing: score >= passingScore,
    feedbackType,
    diff,
    correctAnswer: correctNorm,
    message,
  };
}

// ─────────────────────────────────────────────
// Gap-fill validation
// ─────────────────────────────────────────────

export interface GapFillResult {
  score: number;
  isPassing: boolean;
  gapResults: Array<{
    index: number;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    hasDiacriticError: boolean;
  }>;
  message: string;
}

export function validateGapFill(
  userAnswers: string[],
  correctAnswers: string[],
  passingScore: number = 50
): GapFillResult {
  const gapResults = correctAnswers.map((correct, i) => {
    const user = (userAnswers[i] ?? '').trim().normalize('NFC');
    const correctNorm = correct.trim().normalize('NFC');
    const isExact = user === correctNorm;
    const userStripped = stripDiacritics(user).toLowerCase();
    const correctStripped = stripDiacritics(correctNorm).toLowerCase();
    const hasDiacriticError = !isExact && userStripped === correctStripped;
    return {
      index: i,
      userAnswer: user,
      correctAnswer: correctNorm,
      isCorrect: isExact,
      hasDiacriticError,
    };
  });

  const exactCorrect = gapResults.filter(g => g.isCorrect).length;
  const diacriticPartial = gapResults.filter(g => g.hasDiacriticError).length;
  const total = gapResults.length || 1;

  const score = Math.round(((exactCorrect + diacriticPartial * 0.6) / total) * 100);

  let message = 'Good attempt!';
  if (score === 100) message = 'Perfect! All gaps filled correctly.';
  else if (score >= 75) message = 'Great job! A few tone marks need attention.';
  else if (score >= 50) message = 'Passing score. Focus on the diacritics in the highlighted gaps.';
  else message = 'Keep practising. Review the correct answers in the gaps below.';

  return { score, isPassing: score >= passingScore, gapResults, message };
}
