import { Router } from 'express';
import QRCode from 'qrcode';
import { prisma } from '../lib/prisma';
import { ORG_COOKIE_NAME, verifyToken } from '../lib/auth';
import { FormFieldConfig, generateRegistrationCode } from '../lib/defaults';
import { validateDynamicSubmission } from '../lib/validation';
import { sendRegistrationConfirmationEmail } from '../lib/email';
import { z } from 'zod';

const router = Router();

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function computeRegistrationWindowState(ev: {
  status: string;
  regStartDate: Date | null;
  regEndDate: Date | null;
  totalRemaining: number;
}) {
  const now = new Date();
  if (ev.status === 'CANCELLED') return { open: false, reason: 'This event has been cancelled.' };
  if (ev.status === 'CLOSED') return { open: false, reason: 'Registrations are closed by the organizer.' };
  if (ev.status === 'DRAFT') return { open: false, reason: 'Preview mode — event is not published yet.' };
  if (ev.regStartDate && now < ev.regStartDate) {
    return {
      open: false,
      reason: `Registrations open on ${ev.regStartDate.toLocaleDateString()}.`,
    };
  }
  if (ev.regEndDate && now > ev.regEndDate) {
    return { open: false, reason: 'Registration deadline has passed.' };
  }
  if (ev.totalRemaining <= 0) {
    return { open: false, reason: 'All seats are sold out.' };
  }
  return { open: true, reason: null };
}

// Public directory of currently published events
router.get('/events', async (_req, res) => {
  const events = await prisma.event.findMany({
    where: {
      status: 'PUBLISHED',
      organization: { isActive: true },
    },
    include: {
      organization: { select: { name: true, logoUrl: true } },
      ticketCategories: { select: { capacity: true } },
      _count: { select: { registrations: true } },
    },
    orderBy: { eventDate: 'asc' },
  });

  res.json({
    events: events.map((ev) => {
      const catSum = ev.ticketCategories.reduce((s, c) => s + c.capacity, 0);
      const totalCapacity = ev.maxCapacity ?? catSum;
      return {
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        description: ev.description,
        category: ev.category,
        eventDate: ev.eventDate,
        startTime: ev.startTime,
        endTime: ev.endTime,
        mode: ev.mode,
        venue: ev.venue,
        bannerUrl: ev.bannerUrl,
        logoUrl: ev.logoUrl,
        organizationName: ev.organization.name,
        organizationLogoUrl: ev.organization.logoUrl,
        registrationsCount: ev._count.registrations,
        seatsRemaining: Math.max(0, totalCapacity - ev._count.registrations),
      };
    }),
  });
});

// Public event detail by slug (also allows org owner to preview DRAFT via ?preview=true)
router.get('/events/:slug', async (req, res) => {
  const slug = String(req.params.slug);
  const wantPreview = req.query.preview === 'true';

  const ev = await prisma.event.findUnique({
    where: { slug },
    include: {
      organization: {
        select: { id: true, name: true, logoUrl: true, description: true, isActive: true },
      },
      ticketCategories: {
        orderBy: { sortOrder: 'asc' },
        include: { _count: { select: { registrations: true } } },
      },
      _count: { select: { registrations: true } },
    },
  });

  if (!ev || !ev.organization.isActive || ev.status === 'TAKEDOWN') {
    res.status(404).json({ error: 'Event not found or no longer available.' });
    return;
  }

  if (ev.status === 'DRAFT') {
    let isOwner = false;
    if (wantPreview) {
      const token = req.cookies?.[ORG_COOKIE_NAME];
      const payload = token ? verifyToken(token) : null;
      if (payload && payload.role === 'ORG' && payload.sub === ev.organizationId) {
        isOwner = true;
      }
    }
    if (!isOwner) {
      res.status(404).json({ error: 'This event is not published yet.' });
      return;
    }
  }

  const totalRegistered = ev._count.registrations;
  const categorySum = ev.ticketCategories.reduce((sum, c) => sum + c.capacity, 0);
  const totalCapacity = ev.maxCapacity ?? categorySum;
  const totalRemaining = Math.max(0, totalCapacity - totalRegistered);

  const ticketCategories = ev.ticketCategories.map((tc) => {
    const catRemaining = Math.max(0, tc.capacity - tc._count.registrations);
    return {
      id: tc.id,
      name: tc.name,
      description: tc.description,
      capacity: tc.capacity,
      registered: tc._count.registrations,
      remaining: Math.min(catRemaining, totalRemaining),
    };
  });

  const registrationState = computeRegistrationWindowState({
    status: ev.status,
    regStartDate: ev.regStartDate,
    regEndDate: ev.regEndDate,
    totalRemaining,
  });

  res.json({
    event: {
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      description: ev.description,
      category: ev.category,
      eventDate: ev.eventDate,
      startTime: ev.startTime,
      endTime: ev.endTime,
      mode: ev.mode,
      venue: ev.venue,
      meetingLink: ev.mode !== 'OFFLINE' ? 'Shared upon registration confirmation' : null,
      organizerName: ev.organizerName,
      contactEmail: ev.contactEmail,
      contactPhone: ev.contactPhone,
      bannerUrl: ev.bannerUrl,
      logoUrl: ev.logoUrl,
      galleryUrls: parseJsonSafe<string[]>(ev.galleryUrls, []),
      promoVideoUrl: ev.promoVideoUrl,
      status: ev.status,
      regStartDate: ev.regStartDate,
      regEndDate: ev.regEndDate,
      maxCapacity: totalCapacity,
      totalRegistered,
      totalRemaining,
      registrationState,
      organization: {
        name: ev.organization.name,
        logoUrl: ev.organization.logoUrl,
        description: ev.organization.description,
      },
      landingConfig: parseJsonSafe(ev.landingConfig, {}),
      formSchema: parseJsonSafe<FormFieldConfig[]>(ev.formSchema, []),
      ticketCategories,
    },
  });
});

const registrationBodySchema = z.object({
  ticketCategoryId: z.string().min(1, 'Please select a ticket category'),
  formData: z.record(z.string(), z.unknown()),
  fallbackEmail: z.string().email().optional(),
});

// Submit participant registration with atomic seat allocation
router.post('/events/:slug/register', async (req, res) => {
  const slug = String(req.params.slug);
  const parsedBody = registrationBodySchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Invalid registration payload',
    });
    return;
  }

  const { ticketCategoryId, formData, fallbackEmail } = parsedBody.data;

  const ev = await prisma.event.findUnique({
    where: { slug },
    include: {
      organization: { select: { isActive: true, name: true } },
    },
  });

  if (!ev || !ev.organization.isActive || ev.status === 'TAKEDOWN') {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  if (ev.status !== 'PUBLISHED') {
    res.status(400).json({ error: 'Registrations are not currently open for this event.' });
    return;
  }

  const now = new Date();
  if (ev.regStartDate && now < ev.regStartDate) {
    res.status(400).json({ error: 'Registrations have not opened yet.' });
    return;
  }
  if (ev.regEndDate && now > ev.regEndDate) {
    res.status(400).json({ error: 'Registration deadline has passed.' });
    return;
  }

  const fields = parseJsonSafe<FormFieldConfig[]>(ev.formSchema, []);
  const validation = validateDynamicSubmission(fields, formData);

  if (!validation.valid) {
    res.status(400).json({
      error: 'Please correct the highlighted form errors.',
      fieldErrors: validation.errors,
    });
    return;
  }

  const participantEmail = validation.participantEmail || fallbackEmail || '';
  if (!participantEmail) {
    res.status(400).json({
      error: 'A valid email address is required to receive your registration confirmation.',
    });
    return;
  }

  const registrationCode = generateRegistrationCode(ev.slug);
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const confirmationUrl = `${clientUrl}/event/${ev.slug}/confirmation/${registrationCode}`;

  const qrPayload = JSON.stringify({
    code: registrationCode,
    event: ev.slug,
    name: validation.participantName,
    email: participantEmail,
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 240, margin: 1 });

  let createdReg;
  let ticketCategoryName = '';

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const category = await tx.ticketCategory.findFirst({
        where: { id: ticketCategoryId, eventId: ev.id },
      });

      if (!category) {
        throw new Error('INVALID_CATEGORY');
      }

      if (ev.maxCapacity !== null) {
        const totalRegs = await tx.registration.count({ where: { eventId: ev.id } });
        if (totalRegs >= ev.maxCapacity) {
          throw new Error('EVENT_FULL');
        }
      }

      const categoryRegs = await tx.registration.count({
        where: { ticketCategoryId: category.id },
      });
      if (categoryRegs >= category.capacity) {
        throw new Error('CATEGORY_FULL');
      }

      const reg = await tx.registration.create({
        data: {
          registrationCode,
          eventId: ev.id,
          ticketCategoryId: category.id,
          participantName: validation.participantName,
          participantEmail,
          participantPhone: validation.participantPhone,
          formData: JSON.stringify(validation.sanitizedData),
          qrDataUrl,
          emailStatus: 'LOGGED',
        },
      });

      return { reg, categoryName: category.name };
    });

    createdReg = txResult.reg;
    ticketCategoryName = txResult.categoryName;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'INVALID_CATEGORY') {
      res.status(400).json({ error: 'Selected ticket category is invalid.' });
      return;
    }
    if (msg === 'EVENT_FULL') {
      res.status(409).json({ error: 'Sorry, this event has reached maximum capacity.' });
      return;
    }
    if (msg === 'CATEGORY_FULL') {
      res.status(409).json({
        error: 'Sorry, this ticket category is sold out. Please choose another category.',
      });
      return;
    }
    throw err;
  }

  const emailResult = await sendRegistrationConfirmationEmail({
    registrationId: createdReg.id,
    registrationCode: createdReg.registrationCode,
    participantName: createdReg.participantName,
    participantEmail: createdReg.participantEmail,
    eventTitle: ev.title,
    eventDate: ev.eventDate,
    startTime: ev.startTime,
    endTime: ev.endTime,
    venue: ev.venue || ev.meetingLink || 'Online Event',
    ticketCategoryName,
    organizerName: ev.organizerName,
    qrDataUrl,
    confirmationUrl,
  });

  await prisma.registration.update({
    where: { id: createdReg.id },
    data: {
      emailStatus: emailResult.status,
      emailPreviewUrl: emailResult.previewUrl ?? null,
    },
  });

  res.status(201).json({
    registration: {
      id: createdReg.id,
      registrationCode: createdReg.registrationCode,
      participantName: createdReg.participantName,
      participantEmail: createdReg.participantEmail,
      participantPhone: createdReg.participantPhone,
      ticketCategoryName,
      qrDataUrl,
      emailStatus: emailResult.status,
      emailPreviewUrl: emailResult.previewUrl ?? null,
      createdAt: createdReg.createdAt,
      event: {
        title: ev.title,
        slug: ev.slug,
        eventDate: ev.eventDate,
        startTime: ev.startTime,
        endTime: ev.endTime,
        mode: ev.mode,
        venue: ev.venue,
        meetingLink: ev.meetingLink,
        organizerName: ev.organizerName,
        contactEmail: ev.contactEmail,
      },
    },
  });
});

// Get confirmation / ticket details by registrationCode
router.get('/registrations/:code', async (req, res) => {
  const code = String(req.params.code);
  const reg = await prisma.registration.findUnique({
    where: { registrationCode: code },
    include: {
      ticketCategory: { select: { name: true } },
      event: {
        select: {
          title: true,
          slug: true,
          eventDate: true,
          startTime: true,
          endTime: true,
          mode: true,
          venue: true,
          meetingLink: true,
          organizerName: true,
          contactEmail: true,
          bannerUrl: true,
          logoUrl: true,
          formSchema: true,
        },
      },
    },
  });

  if (!reg) {
    res.status(404).json({ error: 'Registration ticket not found.' });
    return;
  }

  res.json({
    registration: {
      id: reg.id,
      registrationCode: reg.registrationCode,
      participantName: reg.participantName,
      participantEmail: reg.participantEmail,
      participantPhone: reg.participantPhone,
      ticketCategoryName: reg.ticketCategory.name,
      formData: parseJsonSafe<Record<string, unknown>>(reg.formData, {}),
      qrDataUrl: reg.qrDataUrl,
      emailStatus: reg.emailStatus,
      emailPreviewUrl: reg.emailPreviewUrl,
      createdAt: reg.createdAt,
      event: {
        ...reg.event,
        formSchema: parseJsonSafe<FormFieldConfig[]>(reg.event.formSchema, []),
      },
    },
  });
});

export default router;
