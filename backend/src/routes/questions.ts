import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireSession } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function getSeenAudioIds(sessionId: string): Promise<string[]> {
  const answers = await prisma.sessionAnswer.findMany({
    where: { sessionId },
    select: { audioItemId: true },
  });
  return answers.map(a => a.audioItemId);
}

// ─── Easy ────────────────────────────────────────────────────────────────────
router.get('/easy', requireSession, async (req, res) => {
  const { sessionId, languageSetId } = req.session!;
  const seenIds = await getSeenAudioIds(sessionId);

  const items = await prisma.audioItem.findMany({
    where: {
      languageSetId,
      level: 'easy',
      isActive: true,
      id: { notIn: seenIds.length ? seenIds : undefined },
    },
    include: {
      transcript: true,
      distractors: true,
    },
  });

  if (items.length === 0) {
    // Fallback: allow re-use if pool exhausted
    const fallback = await prisma.audioItem.findFirst({
      where: { languageSetId, level: 'easy', isActive: true },
      include: { transcript: true, distractors: true },
    });
    if (!fallback || !fallback.transcript) {
      return res.status(404).json({ error: 'NO_QUESTIONS_AVAILABLE' });
    }
    const opts = buildOptions(fallback.transcript.correctTranscript, fallback.distractors.map(d => d.text));
    return res.json({
      questionId: fallback.id,
      audioUrl: fallback.fileUrl,
      options: opts,
    });
  }

  const item = items[Math.floor(Math.random() * items.length)];
  if (!item.transcript) return res.status(500).json({ error: 'MISSING_TRANSCRIPT' });

  const opts = buildOptions(
    item.transcript.correctTranscript,
    item.distractors.map(d => d.text)
  );

  return res.json({
    questionId: item.id,
    audioUrl: item.fileUrl,
    options: opts,
  });
});

function buildOptions(correct: string, distractors: string[]) {
  const all = [
    { id: 'correct', text: correct, isCorrect: true },
    ...distractors.slice(0, 3).map((d, i) => ({ id: `distractor_${i}`, text: d, isCorrect: false })),
  ];
  return shuffle(all).map(({ id, text }) => ({ id, text }));
}

// ─── Medium ──────────────────────────────────────────────────────────────────
router.get('/medium', requireSession, async (req, res) => {
  const { sessionId, languageSetId } = req.session!;
  const seenIds = await getSeenAudioIds(sessionId);

  const items = await prisma.audioItem.findMany({
    where: {
      languageSetId,
      level: 'medium',
      isActive: true,
      id: { notIn: seenIds.length ? seenIds : undefined },
    },
    include: { transcript: true },
  });

  const pool = items.length ? items : await prisma.audioItem.findMany({
    where: { languageSetId, level: 'medium', isActive: true },
    include: { transcript: true },
  });

  if (!pool.length) return res.status(404).json({ error: 'NO_QUESTIONS_AVAILABLE' });

  const item = pool[Math.floor(Math.random() * pool.length)];
  if (!item.transcript) return res.status(500).json({ error: 'MISSING_TRANSCRIPT' });

  return res.json({
    questionId: item.id,
    audioUrl: item.fileUrl,
    durationSeconds: item.durationSeconds,
  });
});

// ─── Hard ────────────────────────────────────────────────────────────────────
router.get('/hard', requireSession, async (req, res) => {
  const { sessionId, languageSetId } = req.session!;
  const seenIds = await getSeenAudioIds(sessionId);

  // Try to get one of each subMode for variety
  const subModes: Array<'full' | 'gap_fill' | 'correction'> = ['full', 'gap_fill', 'correction'];
  const hardAnswers = await prisma.sessionAnswer.findMany({
    where: { sessionId, level: 'hard' },
    select: { audioItem: { select: { subMode: true } } },
  });
  const usedSubModes = hardAnswers.map(a => a.audioItem.subMode);

  let targetSubMode = subModes.find(m => !usedSubModes.includes(m));
  if (!targetSubMode) targetSubMode = subModes[Math.floor(Math.random() * subModes.length)];

  const items = await prisma.audioItem.findMany({
    where: {
      languageSetId,
      level: 'hard',
      isActive: true,
      id: { notIn: seenIds.length ? seenIds : undefined },
      subMode: targetSubMode,
    },
    include: { transcript: true },
  });

  let item = items[Math.floor(Math.random() * items.length)];

  // Fallback to any hard item
  if (!item) {
    const anyItem = await prisma.audioItem.findFirst({
      where: { languageSetId, level: 'hard', isActive: true },
      include: { transcript: true },
    });
    if (!anyItem || !anyItem.transcript) {
      return res.status(404).json({ error: 'NO_QUESTIONS_AVAILABLE' });
    }
    item = anyItem;
  }

  if (!item.transcript) return res.status(500).json({ error: 'MISSING_TRANSCRIPT' });

  const response: Record<string, unknown> = {
    questionId: item.id,
    audioUrl: item.fileUrl,
    subMode: item.subMode ?? 'full',
    durationSeconds: item.durationSeconds,
  };

  if (item.subMode === 'gap_fill' && item.transcript.gapTemplate) {
    response.template = JSON.parse(item.transcript.gapTemplate);
  }
  if (item.subMode === 'correction' && item.transcript.errorTemplate) {
    response.template = JSON.parse(item.transcript.errorTemplate);
  }

  return res.json(response);
});

export default router;
