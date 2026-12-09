import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import {
  ADMIN_COOKIE_NAME,
  clearAuthCookie,
  hashPassword,
  setAuthCookie,
  signToken,
  verifyPassword,
} from '../lib/auth.js';
import { loginSchema } from '../lib/validation.js';
import { requireAdminAuth } from '../middleware/auth.js';

const router = Router();

async function ensureDefaultAdminExists() {
  const count = await prisma.admin.count();
  if (count === 0) {
    const email = (process.env.ADMIN_EMAIL || 'admin@eventflow.local').toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'AdminPassword123!';
    const passwordHash = await hashPassword(password);
    await prisma.admin.create({
      data: {
        email,
        name: 'Platform Administrator',
        passwordHash,
      },
    });
  }
}

router.post('/login', async (req, res) => {
  await ensureDefaultAdminExists();

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    return;
  }

  const { email, password } = parsed.data;
  const admin = await prisma.admin.findUnique({ where: { email } });
  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    res.status(401).json({ error: 'Invalid admin email or password.' });
    return;
  }

  const token = signToken({ sub: admin.id, role: 'ADMIN', email: admin.email });
  setAuthCookie(res, ADMIN_COOKIE_NAME, token);

  res.json({
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res, ADMIN_COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', requireAdminAuth, (req, res) => {
  res.json({ admin: req.admin });
});

router.get('/overview', requireAdminAuth, async (_req, res) => {
  const [organizations, events, totalRegistrations] = await Promise.all([
    prisma.organization.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        isActive: true,
        createdAt: true,
        _count: { select: { events: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.event.findMany({
      include: {
        organization: { select: { id: true, name: true, email: true, isActive: true } },
        _count: { select: { registrations: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.registration.count(),
  ]);

  res.json({
    stats: {
      totalOrganizations: organizations.length,
      activeOrganizations: organizations.filter((o) => o.isActive).length,
      totalEvents: events.length,
      publishedEvents: events.filter((e) => e.status === 'PUBLISHED').length,
      totalRegistrations,
    },
    organizations: organizations.map((o) => ({
      id: o.id,
      name: o.name,
      email: o.email,
      phone: o.phone,
      logoUrl: o.logoUrl,
      isActive: o.isActive,
      eventsCount: o._count.events,
      createdAt: o.createdAt,
    })),
    events: events.map((e) => ({
      id: e.id,
      title: e.title,
      slug: e.slug,
      category: e.category,
      eventDate: e.eventDate,
      status: e.status,
      takedownReason: e.takedownReason,
      organizationName: e.organization.name,
      organizationId: e.organization.id,
      organizationActive: e.organization.isActive,
      registrationsCount: e._count.registrations,
      createdAt: e.createdAt,
    })),
  });
});

router.patch('/organizations/:id/toggle-active', requireAdminAuth, async (req, res) => {
  const id = String(req.params.id);
  const org = await prisma.organization.findUnique({ where: { id } });
  if (!org) {
    res.status(404).json({ error: 'Organization not found.' });
    return;
  }

  const updated = await prisma.organization.update({
    where: { id },
    data: { isActive: !org.isActive },
    select: { id: true, name: true, isActive: true },
  });

  res.json({ organization: updated });
});

const takedownSchema = z.object({
  action: z.enum(['takedown', 'restore']),
  reason: z.string().trim().max(500).optional(),
});

router.patch('/events/:id/takedown', requireAdminAuth, async (req, res) => {
  const id = String(req.params.id);
  const parsed = takedownSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid takedown request.' });
    return;
  }

  const ev = await prisma.event.findUnique({ where: { id } });
  if (!ev) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const updated = await prisma.event.update({
    where: { id },
    data:
      parsed.data.action === 'takedown'
        ? {
            status: 'TAKEDOWN',
            takedownReason: parsed.data.reason || 'Removed by platform administrator',
          }
        : {
            status: 'DRAFT',
            takedownReason: null,
          },
    select: { id: true, title: true, status: true, takedownReason: true },
  });

  res.json({ event: updated });
});

export default router;
