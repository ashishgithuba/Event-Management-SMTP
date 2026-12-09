import { prisma } from '../lib/prisma.js';
import { ADMIN_COOKIE_NAME, ORG_COOKIE_NAME, verifyToken } from '../lib/auth.js';

export async function requireOrgAuth(req, res, next) {
  const token = req.cookies?.[ORG_COOKIE_NAME];
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'ORG') {
    res.status(401).json({ error: 'Invalid or expired organization session.' });
    return;
  }

  const org = await prisma.organization.findUnique({
    where: { id: payload.sub },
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

  if (!org) {
    res.status(401).json({ error: 'Organization account not found.' });
    return;
  }

  if (!org.isActive) {
    res.status(403).json({
      error: 'Your organization account has been deactivated by the platform administrator.',
    });
    return;
  }

  req.org = org;
  next();
}

export async function requireAdminAuth(req, res, next) {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'ADMIN') {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }

  const admin = await prisma.admin.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, name: true },
  });

  if (!admin) {
    res.status(401).json({ error: 'Admin account not found.' });
    return;
  }

  req.admin = admin;
  next();
}

export function errorHandler(err, _req, res, _next) {
  console.error('[API Error]', err);
  if (err.message?.includes('Only JPG') || err.message?.includes('Allowed file types')) {
    res.status(400).json({ error: err.message });
    return;
  }
  if (err.name === 'MulterError') {
    res.status(400).json({ error: `File upload error: ${err.message}` });
    return;
  }
  res.status(500).json({ error: 'An unexpected server error occurred.' });
}
