import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import {
  clearAuthCookie,
  hashPassword,
  ORG_COOKIE_NAME,
  setAuthCookie,
  signToken,
  verifyPassword,
} from '../lib/auth.js';
import { loginSchema, orgSignupSchema } from '../lib/validation.js';
import { requireOrgAuth } from '../middleware/auth.js';

const router = Router();

router.post('/signup', async (req, res) => {
  const parsed = orgSignupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Validation failed',
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { name, email, phone, password, description, logoUrl } = parsed.data;

  const existing = await prisma.organization.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'An organization with this email already exists.' });
    return;
  }

  const passwordHash = await hashPassword(password);

  const org = await prisma.organization.create({
    data: {
      name,
      email,
      phone,
      passwordHash,
      description: description || null,
      logoUrl: logoUrl || null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      logoUrl: true,
      description: true,
      isActive: true,
      createdAt: true,
    },
  });

  const token = signToken({ sub: org.id, role: 'ORG', email: org.email });
  setAuthCookie(res, ORG_COOKIE_NAME, token);

  res.status(201).json({ organization: org });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid login credentials',
    });
    return;
  }

  const { email, password } = parsed.data;
  const org = await prisma.organization.findUnique({ where: { email } });

  if (!org) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const valid = await verifyPassword(password, org.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (!org.isActive) {
    res.status(403).json({
      error: 'Your organization account is currently deactivated. Contact platform support.',
    });
    return;
  }

  const token = signToken({ sub: org.id, role: 'ORG', email: org.email });
  setAuthCookie(res, ORG_COOKIE_NAME, token);

  res.json({
    organization: {
      id: org.id,
      name: org.name,
      email: org.email,
      phone: org.phone,
      logoUrl: org.logoUrl,
      description: org.description,
      isActive: org.isActive,
    },
  });
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res, ORG_COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', requireOrgAuth, (req, res) => {
  res.json({ organization: req.org });
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().regex(/^[+\d\s()-]{7,20}$/).optional(),
  description: z.string().trim().max(1000).optional(),
  logoUrl: z.string().trim().nullable().optional(),
});

router.patch('/profile', requireOrgAuth, async (req, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update' });
    return;
  }

  const updated = await prisma.organization.update({
    where: { id: req.org.id },
    data: parsed.data,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      logoUrl: true,
      description: true,
      isActive: true,
    },
  });

  res.json({ organization: updated });
});

export default router;
