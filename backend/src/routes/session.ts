import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireSession } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Get current session state
router.get('/state', requireSession, async (req, res) => {
  const session = await prisma.session.findUnique({
    where: { id: req.session!.sessionId },
    include: {
      answers: { orderBy: { submittedAt: 'asc' } },
    },
  });
  if (!session) return res.status(404).json({ error: 'SESSION_NOT_FOUND' });

  return res.json({
    sessionId: session.id,
    currentLevel: session.currentLevel,
    totalScore: session.totalScore,
    badge: session.badge,
    easyScore: session.easyScore,
    mediumScore: session.mediumScore,
    hardScore: session.hardScore,
    answers: session.answers,
  });
});

// Update current level
router.patch('/level', requireSession, async (req, res) => {
  const { level } = req.body;
  const validLevels = ['onboarding', 'easy', 'medium', 'hard', 'summary'];
  if (!validLevels.includes(level)) return res.status(400).json({ error: 'INVALID_LEVEL' });

  await prisma.session.update({
    where: { id: req.session!.sessionId },
    data: { currentLevel: level },
  });
  return res.json({ success: true });
});

// Complete session
router.post('/complete', requireSession, async (req, res) => {
  const { sessionId } = req.session!;

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return res.status(404).json({ error: 'SESSION_NOT_FOUND' });

  // Compute badge
  const easyScore = session.easyScore ?? 0;
  const mediumScore = session.mediumScore ?? 0;
  const hardScore = session.hardScore ?? 0;

  let badge = 'bronze';
  const passedEasy = easyScore > 0;
  const passedMedium = mediumScore >= 50;
  const highHard = hardScore >= 75;
  const nearPerfect = easyScore >= 90 && mediumScore >= 90 && hardScore >= 90;

  if (nearPerfect) badge = 'diamond';
  else if (highHard) badge = 'gold';
  else if (passedEasy && passedMedium) badge = 'silver';

  const totalScore = Math.round(
    (easyScore * 0.2) + (mediumScore * 0.35) + (hardScore * 0.45)
  );

  await prisma.session.update({
    where: { id: sessionId },
    data: {
      completedAt: new Date(),
      currentLevel: 'summary',
      badge,
      totalScore,
    },
  });

  return res.json({
    mainProjectUrl: process.env.MAIN_PROJECT_URL,
    badge,
    totalScore,
  });
});

export default router;
