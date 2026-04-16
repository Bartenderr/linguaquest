import { Router } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { PrismaClient } from '@prisma/client';
import { codeAttemptLimiter } from '../middleware/rateLimiter';

const router = Router();
const prisma = new PrismaClient();

// ─── Validate access code ──────────────────────────────────────────────────
const ValidateCodeSchema = z.object({ code: z.string().min(4).max(12) });

router.post('/validate-code', codeAttemptLimiter, async (req, res) => {
  const parsed = ValidateCodeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_REQUEST' });

  const { code } = parsed.data;
  const normalizedCode = code.toUpperCase();

  const accessCode = await prisma.accessCode.findUnique({
    where: { code: normalizedCode },
    include: { languageSet: true },
  });

  if (!accessCode || accessCode.isRevoked) {
    return res.status(400).json({ error: 'INVALID_CODE' });
  }

  if (accessCode.expiresAt && accessCode.expiresAt < new Date()) {
    return res.status(400).json({ error: 'EXPIRED_CODE' });
  }

  if (accessCode.maxUses !== null && accessCode.useCount >= accessCode.maxUses) {
    return res.status(400).json({ error: 'MAX_USES_REACHED' });
  }

  // Create session
  const session = await prisma.session.create({
    data: {
      accessCodeId: accessCode.id,
      currentLevel: 'onboarding',
    },
  });

  // Increment use count
  await prisma.accessCode.update({
    where: { id: accessCode.id },
    data: { useCount: { increment: 1 } },
  });

  const sessionToken = jwt.sign(
    { sessionId: session.id, languageSetId: accessCode.languageSetId },
    process.env.JWT_SECRET!,
    { expiresIn: '4h' }
  );

  return res.json({
    sessionToken,
    sessionId: session.id,
    languageSet: {
      id: accessCode.languageSet.id,
      name: accessCode.languageSet.name,
      code: accessCode.languageSet.code,
      instructionAudioUrl: accessCode.languageSet.instructionAudioUrl,
      instructionText: accessCode.languageSet.instructionText,
    },
  });
});

// ─── Admin login ────────────────────────────────────────────────────────────
const AdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  totp: z.string().optional(),
});

router.post('/admin/login', async (req, res) => {
  const parsed = AdminLoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_REQUEST' });

  const { email, password, totp } = parsed.data;
  const admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin) return res.status(401).json({ error: 'INVALID_CREDENTIALS' });

  const passwordOk = await bcrypt.compare(password, admin.passwordHash);
  if (!passwordOk) return res.status(401).json({ error: 'INVALID_CREDENTIALS' });

  // TOTP check
  if (admin.totpEnabled && admin.totpSecret) {
    if (!totp) return res.status(401).json({ error: 'TOTP_REQUIRED' });
    const isValid = authenticator.verify({ token: totp, secret: admin.totpSecret });
    if (!isValid) return res.status(401).json({ error: 'INVALID_TOTP' });
  }

  // First login — generate TOTP secret if not set
  let totpSetupData: { qrCode: string; secret: string } | undefined;
  if (!admin.totpSecret) {
    const secret = authenticator.generateSecret();
    const otpAuthUrl = authenticator.keyuri(email, 'LinguaQuest', secret);
    const qrCode = await QRCode.toDataURL(otpAuthUrl);

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { totpSecret: secret, totpEnabled: false },
    });

    totpSetupData = { qrCode, secret };
  }

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLogin: new Date() },
  });

  const adminToken = jwt.sign(
    { adminId: admin.id, email: admin.email },
    process.env.ADMIN_JWT_SECRET!,
    { expiresIn: '8h' }
  );

  res.cookie('adminToken', adminToken, {
    httpOnly: true,
    secure: false, // set true in production with HTTPS
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
  });

  return res.json({
    success: true,
    totpSetupRequired: !admin.totpSecret,
    totpSetupData,
  });
});

// ─── Admin TOTP confirm ──────────────────────────────────────────────────────
router.post('/admin/confirm-totp', async (req, res) => {
  const { email, totp } = req.body;
  const admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin || !admin.totpSecret) return res.status(400).json({ error: 'NOT_FOUND' });

  const isValid = authenticator.verify({ token: totp, secret: admin.totpSecret });
  if (!isValid) return res.status(401).json({ error: 'INVALID_TOTP' });

  await prisma.adminUser.update({ where: { id: admin.id }, data: { totpEnabled: true } });
  return res.json({ success: true });
});

// ─── Admin logout ────────────────────────────────────────────────────────────
router.post('/admin/logout', (_req, res) => {
  res.clearCookie('adminToken');
  return res.json({ success: true });
});

export default router;
