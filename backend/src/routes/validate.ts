import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { requireSession } from '../middleware/auth';
import { validateTranscript, validateGapFill } from '../lib/diacriticValidator';

const router = Router();
const prisma = new PrismaClient();

async function getLanguageConfig(languageSetId: string) {
  const langSet = await prisma.languageSet.findUnique({ where: { id: languageSetId } });
  const code = langSet?.code ?? 'yo';
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require(`../config/languages/${code}.json`) as { passingScore: number };
  } catch {
    return { passingScore: 50 };
  }
}

// ─── Easy ────────────────────────────────────────────────────────────────────
const EasyValidateSchema = z.object({
  questionId: z.string(),
  selectedOptionId: z.string(),
  timeTakenMs: z.number().optional(),
});

router.post('/easy', requireSession, async (req, res) => {
  const parsed = EasyValidateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_REQUEST' });

  const { questionId, selectedOptionId, timeTakenMs } = parsed.data;
  const { sessionId } = req.session!;

  const item = await prisma.audioItem.findUnique({
    where: { id: questionId },
    include: { transcript: true, distractors: true },
  });

  if (!item || !item.transcript) return res.status(404).json({ error: 'QUESTION_NOT_FOUND' });

  // Reconstruct the correct option ID
  // We stored 'correct' as ID for correct option during question fetch
  const isCorrect = selectedOptionId === 'correct';
  const points = isCorrect ? 10 : 0;

  // Record answer
  await prisma.sessionAnswer.create({
    data: {
      sessionId,
      audioItemId: questionId,
      level: 'easy',
      userInput: selectedOptionId,
      score: isCorrect ? 100 : 0,
      feedbackType: isCorrect ? 'exact' : 'wrong',
      timeTakenMs: timeTakenMs ?? null,
    },
  });

  // Update session easy score
  const easyAnswers = await prisma.sessionAnswer.findMany({
    where: { sessionId, level: 'easy' },
  });
  const correctCount = easyAnswers.filter(a => a.score === 100).length;
  const easyScore = (correctCount / Math.max(easyAnswers.length, 1)) * 100;

  await prisma.session.update({
    where: { id: sessionId },
    data: { easyScore },
  });

  return res.json({
    isCorrect,
    correctOptionId: 'correct',
    explanation: isCorrect
      ? 'Correct! This transcription includes all tone marks and proper diacritics.'
      : `The correct answer is highlighted. Pay close attention to tone marks (á, à, etc.) and underdot letters (ọ, ẹ, ṣ).`,
    points,
  });
});

// ─── Medium ──────────────────────────────────────────────────────────────────
const MediumValidateSchema = z.object({
  questionId: z.string(),
  userInput: z.string(),
  timeTakenMs: z.number().optional(),
});

router.post('/medium', requireSession, async (req, res) => {
  const parsed = MediumValidateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_REQUEST' });

  const { questionId, userInput, timeTakenMs } = parsed.data;
  const { sessionId, languageSetId } = req.session!;

  const item = await prisma.audioItem.findUnique({
    where: { id: questionId },
    include: { transcript: true },
  });

  if (!item || !item.transcript) return res.status(404).json({ error: 'QUESTION_NOT_FOUND' });

  const langConfig = await getLanguageConfig(languageSetId);
  const result = validateTranscript(userInput, item.transcript.correctTranscript, langConfig.passingScore);

  await prisma.sessionAnswer.create({
    data: {
      sessionId,
      audioItemId: questionId,
      level: 'medium',
      userInput,
      score: result.score,
      feedbackType: result.feedbackType,
      timeTakenMs: timeTakenMs ?? null,
    },
  });

  // Update session medium score (best of attempts)
  const mediumAnswers = await prisma.sessionAnswer.findMany({
    where: { sessionId, level: 'medium' },
  });
  const mediumScore = Math.max(...mediumAnswers.map(a => a.score ?? 0), 0);
  await prisma.session.update({ where: { id: sessionId }, data: { mediumScore } });

  return res.json({
    score: result.score,
    isPassing: result.isPassing,
    feedbackType: result.feedbackType,
    diff: result.diff,
    correctAnswer: result.correctAnswer,
    message: result.message,
  });
});

// ─── Hard ────────────────────────────────────────────────────────────────────
const HardValidateSchema = z.object({
  questionId: z.string(),
  subMode: z.enum(['full', 'gap_fill', 'correction']),
  userInput: z.union([z.string(), z.array(z.string()), z.record(z.string())]),
  timeTakenMs: z.number().optional(),
});

router.post('/hard', requireSession, async (req, res) => {
  const parsed = HardValidateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_REQUEST' });

  const { questionId, subMode, userInput, timeTakenMs } = parsed.data;
  const { sessionId, languageSetId } = req.session!;

  const item = await prisma.audioItem.findUnique({
    where: { id: questionId },
    include: { transcript: true },
  });

  if (!item || !item.transcript) return res.status(404).json({ error: 'QUESTION_NOT_FOUND' });

  const langConfig = await getLanguageConfig(languageSetId);
  let score = 0;
  let feedbackType = 'wrong';
  let diff: unknown[] = [];
  let message = '';
  let correctAnswer = item.transcript.correctTranscript;

  if (subMode === 'full' || subMode === 'correction') {
    const inputText = typeof userInput === 'string' ? userInput : JSON.stringify(userInput);
    const result = validateTranscript(inputText, item.transcript.correctTranscript, langConfig.passingScore);
    score = result.score;
    feedbackType = result.feedbackType;
    diff = result.diff;
    message = result.message;
    correctAnswer = result.correctAnswer;
  } else if (subMode === 'gap_fill') {
    const userAnswers = Array.isArray(userInput) ? userInput : Object.values(userInput);
    const gapData = item.transcript.gapTemplate
      ? JSON.parse(item.transcript.gapTemplate)
      : null;
    if (gapData?.gaps) {
      const correctAnswers = gapData.gaps.map((g: { answer: string }) => g.answer);
      const result = validateGapFill(userAnswers, correctAnswers, langConfig.passingScore);
      score = result.score;
      feedbackType = result.isPassing ? 'partial_diacritics' : 'wrong';
      diff = result.gapResults;
      message = result.message;
    }
  }

  const isFlagged = score < 40;

  await prisma.sessionAnswer.create({
    data: {
      sessionId,
      audioItemId: questionId,
      level: 'hard',
      userInput: typeof userInput === 'string' ? userInput : JSON.stringify(userInput),
      score,
      feedbackType,
      timeTakenMs: timeTakenMs ?? null,
    },
  });

  if (isFlagged) {
    await prisma.session.update({ where: { id: sessionId }, data: { isFlaggedForReview: true } });
  }

  // Update hard score
  const hardAnswers = await prisma.sessionAnswer.findMany({
    where: { sessionId, level: 'hard' },
  });
  const hardScore = hardAnswers.reduce((sum, a) => sum + (a.score ?? 0), 0) / Math.max(hardAnswers.length, 1);
  await prisma.session.update({ where: { id: sessionId }, data: { hardScore } });

  return res.json({ score, feedbackType, diff, correctAnswer, message, isFlagged });
});

export default router;
