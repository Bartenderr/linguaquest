import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { requireAdmin } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const prisma = new PrismaClient();

// ─── File upload (local storage) ────────────────────────────────────────────
const uploadsDir = path.resolve(process.env.UPLOADS_DIR ?? './uploads', 'audio');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Invalid file type'));
  },
});

// ─── Audio Pool ──────────────────────────────────────────────────────────────
router.get('/audio', requireAdmin, async (_req, res) => {
  const items = await prisma.audioItem.findMany({
    include: { transcript: true, distractors: true, languageSet: true },
    orderBy: { createdAt: 'desc' },
  });
  return res.json(items);
});

router.post('/audio', requireAdmin, upload.single('audio'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'NO_FILE' });

  const {
    languageSetId, level, subMode, difficulty,
    correctTranscript, distractors, gapTemplate, errorTemplate, tags,
  } = req.body;

  if (!languageSetId || !level || !correctTranscript) {
    fs.unlinkSync(file.path);
    return res.status(400).json({ error: 'MISSING_FIELDS' });
  }

  const fileUrl = `/uploads/audio/${file.filename}`;

  const item = await prisma.audioItem.create({
    data: {
      languageSetId,
      level,
      subMode: subMode || null,
      fileUrl,
      difficulty: difficulty ? parseInt(difficulty) : 3,
      tags: tags ? JSON.stringify(tags.split(',').map((t: string) => t.trim())) : '[]',
      transcript: {
        create: {
          correctTranscript,
          correctStripped: correctTranscript, // simplified for demo
          gapTemplate: gapTemplate || null,
          errorTemplate: errorTemplate || null,
        },
      },
    },
  });

  // Add distractors for easy level
  if (level === 'easy' && distractors) {
    const dArr = Array.isArray(distractors) ? distractors : [distractors];
    await prisma.distractor.createMany({
      data: dArr.map((text: string) => ({
        audioItemId: item.id,
        text,
        errorType: 'distractor',
      })),
    });
  }

  return res.json({ success: true, item });
});

router.patch('/audio/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { isActive, correctTranscript, difficulty } = req.body;

  const updated = await prisma.audioItem.update({
    where: { id },
    data: {
      isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      difficulty: difficulty ? parseInt(difficulty) : undefined,
    },
  });

  if (correctTranscript) {
    await prisma.transcript.update({
      where: { audioItemId: id },
      data: { correctTranscript },
    });
  }

  return res.json(updated);
});

router.delete('/audio/:id', requireAdmin, async (req, res) => {
  await prisma.audioItem.update({
    where: { id: req.params.id },
    data: { isActive: false },
  });
  return res.json({ success: true });
});

// ─── Access Codes ────────────────────────────────────────────────────────────
const GenerateCodesSchema = z.object({
  count: z.number().min(1).max(500).default(1),
  languageSetId: z.string(),
  type: z.enum(['single_use', 'multi_use']).default('multi_use'),
  maxUses: z.number().optional(),
  expiresAt: z.string().optional(),
});

router.get('/codes', requireAdmin, async (_req, res) => {
  const codes = await prisma.accessCode.findMany({
    include: { languageSet: { select: { name: true } }, _count: { select: { sessions: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return res.json(codes);
});

router.post('/codes', requireAdmin, async (req, res) => {
  const parsed = GenerateCodesSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_REQUEST' });

  const { count, languageSetId, type, maxUses, expiresAt } = parsed.data;

  const codes = [];
  for (let i = 0; i < count; i++) {
    const code = generateCode();
    const created = await prisma.accessCode.create({
      data: {
        code,
        type,
        maxUses: type === 'single_use' ? 1 : (maxUses ?? null),
        languageSetId,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });
    codes.push(created);
  }

  return res.json({ codes });
});

router.patch('/codes/:id/revoke', requireAdmin, async (req, res) => {
  await prisma.accessCode.update({
    where: { id: req.params.id },
    data: { isRevoked: true },
  });
  return res.json({ success: true });
});

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ─── Analytics ───────────────────────────────────────────────────────────────
router.get('/analytics', requireAdmin, async (_req, res) => {
  const [totalSessions, completedSessions, flaggedSessions] = await Promise.all([
    prisma.session.count(),
    prisma.session.count({ where: { completedAt: { not: null } } }),
    prisma.session.count({ where: { isFlaggedForReview: true } }),
  ]);

  const levelDropoff = {
    started: totalSessions,
    reachedMedium: await prisma.session.count({ where: { currentLevel: { in: ['medium', 'hard', 'summary'] } } }),
    reachedHard: await prisma.session.count({ where: { currentLevel: { in: ['hard', 'summary'] } } }),
    completed: completedSessions,
  };

  const avgScores = await prisma.session.aggregate({
    _avg: { easyScore: true, mediumScore: true, hardScore: true, totalScore: true },
    where: { completedAt: { not: null } },
  });

  const recentSessions = await prisma.session.findMany({
    take: 20,
    orderBy: { startedAt: 'desc' },
    include: {
      accessCode: { select: { code: true } },
    },
  });

  const feedbackBreakdown = await prisma.sessionAnswer.groupBy({
    by: ['feedbackType'],
    _count: { feedbackType: true },
    where: { level: { in: ['medium', 'hard'] } },
  });

  const dailyCompletions = await prisma.session.groupBy({
    by: ['completedAt'],
    _count: { id: true },
    where: { completedAt: { not: null } },
    orderBy: { completedAt: 'asc' },
  });

  return res.json({
    totalSessions,
    completedSessions,
    flaggedSessions,
    completionRate: totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
    levelDropoff,
    avgScores: avgScores._avg,
    recentSessions,
    feedbackBreakdown,
    dailyCompletions,
  });
});

router.get('/sessions', requireAdmin, async (_req, res) => {
  const sessions = await prisma.session.findMany({
    include: {
      accessCode: { select: { code: true, languageSet: { select: { name: true } } } },
      answers: { select: { level: true, score: true, feedbackType: true } },
    },
    orderBy: { startedAt: 'desc' },
    take: 100,
  });
  return res.json(sessions);
});

router.get('/language-sets', requireAdmin, async (_req, res) => {
  const sets = await prisma.languageSet.findMany();
  return res.json(sets);
});

router.post('/language-sets', requireAdmin, async (req, res) => {
  const { name, code, instructionText } = req.body;
  const ls = await prisma.languageSet.create({
    data: { name, code, instructionText: instructionText ?? null },
  });
  return res.json(ls);
});

export default router;
