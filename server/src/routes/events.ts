import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireOrgAuth } from '../middleware/auth';
import {
  createDefaultFormSchema,
  createDefaultLandingConfig,
  FormFieldConfig,
  slugify,
} from '../lib/defaults';
import {
  eventCreateSchema,
  eventUpdateSchema,
  formSchemaUpdateValidator,
  ticketCategoriesBatchSchema,
} from '../lib/validation';
import { z } from 'zod';

const router = Router();

// All routes in this router require authenticated active organization
router.use(requireOrgAuth);

async function getOwnedEventOr404(eventId: string, orgId: string) {
  return prisma.event.findFirst({
    where: { id: eventId, organizationId: orgId },
  });
}

async function generateUniqueSlug(desired: string, excludeEventId?: string): Promise<string> {
  const base = slugify(desired);
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await prisma.event.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeEventId) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter++;
  }
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// List all events belonging to this organization
router.get('/', async (req, res) => {
  const events = await prisma.event.findMany({
    where: { organizationId: req.org!.id },
    include: {
      ticketCategories: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { registrations: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    events: events.map((ev) => ({
      ...ev,
      galleryUrls: parseJsonSafe<string[]>(ev.galleryUrls, []),
      registrationsCount: ev._count.registrations,
    })),
  });
});

// Create a new event with default landing config, form schema, and General ticket
router.post('/', async (req, res) => {
  const parsed = eventCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Validation failed',
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const data = parsed.data;
  const eventDate = new Date(data.eventDate);
  if (Number.isNaN(eventDate.getTime())) {
    res.status(400).json({ error: 'Invalid event date.' });
    return;
  }

  const slug = await generateUniqueSlug(data.slug || data.title);
  const landingConfig = createDefaultLandingConfig({
    title: data.title,
    description: data.description,
    venue: data.venue,
    mode: data.mode,
    meetingLink: data.meetingLink,
    organizerName: data.organizerName,
    contactEmail: data.contactEmail,
    contactPhone: data.contactPhone,
  });
  const formSchema = createDefaultFormSchema();

  const created = await prisma.event.create({
    data: {
      organizationId: req.org!.id,
      title: data.title,
      slug,
      description: data.description,
      category: data.category,
      eventDate,
      startTime: data.startTime,
      endTime: data.endTime,
      mode: data.mode,
      venue: data.venue || null,
      meetingLink: data.meetingLink || null,
      organizerName: data.organizerName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      bannerUrl: data.bannerUrl || null,
      logoUrl: data.logoUrl || null,
      galleryUrls: JSON.stringify(data.galleryUrls || []),
      promoVideoUrl: data.promoVideoUrl || null,
      maxCapacity: data.maxCapacity ?? null,
      regStartDate: data.regStartDate ? new Date(data.regStartDate) : null,
      regEndDate: data.regEndDate ? new Date(data.regEndDate) : null,
      status: 'DRAFT',
      landingConfig: JSON.stringify(landingConfig),
      formSchema: JSON.stringify(formSchema),
      ticketCategories: {
        create: [
          {
            name: 'General Pass',
            description: 'Free general admission ticket',
            capacity: data.maxCapacity ?? 100,
            sortOrder: 0,
          },
        ],
      },
    },
    include: {
      ticketCategories: { orderBy: { sortOrder: 'asc' } },
    },
  });

  res.status(201).json({
    event: {
      ...created,
      galleryUrls: parseJsonSafe<string[]>(created.galleryUrls, []),
      landingConfig,
      formSchema,
    },
  });
});

// Get full single event owned by org
router.get('/:id', async (req, res) => {
  const id = String(req.params.id);
  const ev = await prisma.event.findFirst({
    where: { id, organizationId: req.org!.id },
    include: {
      ticketCategories: {
        orderBy: { sortOrder: 'asc' },
        include: { _count: { select: { registrations: true } } },
      },
      _count: { select: { registrations: true } },
    },
  });

  if (!ev) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  res.json({
    event: {
      ...ev,
      galleryUrls: parseJsonSafe<string[]>(ev.galleryUrls, []),
      landingConfig: parseJsonSafe(ev.landingConfig, {}),
      formSchema: parseJsonSafe<FormFieldConfig[]>(ev.formSchema, []),
      registrationsCount: ev._count.registrations,
      ticketCategories: ev.ticketCategories.map((tc) => ({
        id: tc.id,
        name: tc.name,
        description: tc.description,
        capacity: tc.capacity,
        sortOrder: tc.sortOrder,
        registered: tc._count.registrations,
        remaining: Math.max(0, tc.capacity - tc._count.registrations),
      })),
    },
  });
});

// Update basic event details & media
router.put('/:id', async (req, res) => {
  const id = String(req.params.id);
  const existing = await getOwnedEventOr404(id, req.org!.id);
  if (!existing) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const parsed = eventUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Validation failed',
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const data = parsed.data;
  let nextSlug = existing.slug;
  if (data.slug && data.slug !== existing.slug) {
    const collision = await prisma.event.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });
    if (collision && collision.id !== id) {
      res.status(409).json({ error: 'This custom URL slug is already in use.' });
      return;
    }
    nextSlug = data.slug;
  }

  const updated = await prisma.event.update({
    where: { id },
    data: {
      title: data.title ?? existing.title,
      slug: nextSlug,
      description: data.description ?? existing.description,
      category: data.category ?? existing.category,
      eventDate: data.eventDate ? new Date(data.eventDate) : existing.eventDate,
      startTime: data.startTime ?? existing.startTime,
      endTime: data.endTime ?? existing.endTime,
      mode: data.mode ?? existing.mode,
      venue: data.venue !== undefined ? data.venue : existing.venue,
      meetingLink: data.meetingLink !== undefined ? data.meetingLink : existing.meetingLink,
      organizerName: data.organizerName ?? existing.organizerName,
      contactEmail: data.contactEmail ?? existing.contactEmail,
      contactPhone: data.contactPhone ?? existing.contactPhone,
      bannerUrl: data.bannerUrl !== undefined ? data.bannerUrl : existing.bannerUrl,
      logoUrl: data.logoUrl !== undefined ? data.logoUrl : existing.logoUrl,
      galleryUrls:
        data.galleryUrls !== undefined ? JSON.stringify(data.galleryUrls) : existing.galleryUrls,
      promoVideoUrl:
        data.promoVideoUrl !== undefined ? data.promoVideoUrl : existing.promoVideoUrl,
      maxCapacity: data.maxCapacity !== undefined ? data.maxCapacity : existing.maxCapacity,
      regStartDate:
        data.regStartDate !== undefined
          ? data.regStartDate
            ? new Date(data.regStartDate)
            : null
          : existing.regStartDate,
      regEndDate:
        data.regEndDate !== undefined
          ? data.regEndDate
            ? new Date(data.regEndDate)
            : null
          : existing.regEndDate,
    },
  });

  res.json({
    event: {
      ...updated,
      galleryUrls: parseJsonSafe<string[]>(updated.galleryUrls, []),
    },
  });
});

// Delete event owned by org
router.delete('/:id', async (req, res) => {
  const id = String(req.params.id);
  const existing = await getOwnedEventOr404(id, req.org!.id);
  if (!existing) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  // Delete registrations first due to Restrict FK on TicketCategory -> Registration
  await prisma.$transaction(async (tx) => {
    await tx.registration.deleteMany({ where: { eventId: id } });
    await tx.event.delete({ where: { id } });
  });

  res.json({ ok: true });
});

// Update landing page builder config
const landingConfigSchema = z.object({
  template: z.enum(['modern', 'summit', 'editorial']),
  primaryColor: z.string().min(4).max(30),
  accentColor: z.string().min(4).max(30),
  backgroundColor: z.string().min(4).max(30),
  font: z.enum(['sans', 'display', 'serif']),
  heroHeading: z.string().trim().min(1, 'Hero heading is required').max(200),
  heroSubheading: z.string().trim().max(500).optional().default(''),
  ctaText: z.string().trim().min(1).max(60).optional().default('Register Now'),
  showHighlights: z.boolean().default(true),
  highlights: z.array(z.string().trim()).default([]),
  sections: z
    .array(
      z.object({
        id: z.string().min(1),
        type: z.enum(['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact']),
        title: z.string().trim().min(1).max(120),
        enabled: z.boolean(),
        data: z.record(z.string(), z.unknown()),
      })
    )
    .min(1),
});

router.put('/:id/landing-page', async (req, res) => {
  const id = String(req.params.id);
  const existing = await getOwnedEventOr404(id, req.org!.id);
  if (!existing) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const parsed = landingConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid landing page configuration',
    });
    return;
  }

  const updated = await prisma.event.update({
    where: { id },
    data: { landingConfig: JSON.stringify(parsed.data) },
    select: { id: true, landingConfig: true },
  });

  res.json({ landingConfig: parseJsonSafe(updated.landingConfig, parsed.data) });
});

// Update dynamic registration form builder fields
router.put('/:id/form-schema', async (req, res) => {
  const id = String(req.params.id);
  const existing = await getOwnedEventOr404(id, req.org!.id);
  if (!existing) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const parsed = formSchemaUpdateValidator.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid form schema',
    });
    return;
  }

  // Ensure field keys are unique
  const keys = new Set<string>();
  for (const field of parsed.data.fields) {
    if (keys.has(field.key)) {
      res.status(400).json({ error: `Duplicate field key "${field.key}" detected.` });
      return;
    }
    keys.add(field.key);
  }

  const updated = await prisma.event.update({
    where: { id },
    data: { formSchema: JSON.stringify(parsed.data.fields) },
    select: { id: true, formSchema: true },
  });

  res.json({ formSchema: parseJsonSafe<FormFieldConfig[]>(updated.formSchema, []) });
});

// Update ticket categories & registration window / max capacity
router.put('/:id/tickets', async (req, res) => {
  const id = String(req.params.id);
  const existing = await getOwnedEventOr404(id, req.org!.id);
  if (!existing) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const parsed = ticketCategoriesBatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid ticket category configuration',
    });
    return;
  }

  const { maxCapacity, regStartDate, regEndDate, categories } = parsed.data;

  if (regStartDate && regEndDate && new Date(regStartDate) > new Date(regEndDate)) {
    res.status(400).json({
      error: 'Registration start date must be earlier than registration end date.',
    });
    return;
  }

  const existingCategories = await prisma.ticketCategory.findMany({
    where: { eventId: id },
    include: { _count: { select: { registrations: true } } },
  });

  const existingById = new Map(existingCategories.map((c) => [c.id, c]));
  const incomingIds = new Set(categories.map((c) => c.id).filter(Boolean) as string[]);

  // Verify no category with existing registrations is being removed or shrunk below count
  for (const oldCat of existingCategories) {
    if (!incomingIds.has(oldCat.id) && oldCat._count.registrations > 0) {
      res.status(400).json({
        error: `Cannot delete ticket category "${oldCat.name}" because ${oldCat._count.registrations} participant(s) have already registered with it.`,
      });
      return;
    }
  }

  for (const cat of categories) {
    if (cat.id && existingById.has(cat.id)) {
      const prev = existingById.get(cat.id)!;
      if (cat.capacity < prev._count.registrations) {
        res.status(400).json({
          error: `Capacity for "${cat.name}" cannot be less than current registrations (${prev._count.registrations}).`,
        });
        return;
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.event.update({
      where: { id },
      data: {
        maxCapacity: maxCapacity ?? null,
        regStartDate: regStartDate ? new Date(regStartDate) : null,
        regEndDate: regEndDate ? new Date(regEndDate) : null,
      },
    });

    const toDelete = existingCategories
      .filter((c) => !incomingIds.has(c.id))
      .map((c) => c.id);
    if (toDelete.length > 0) {
      await tx.ticketCategory.deleteMany({ where: { id: { in: toDelete } } });
    }

    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i];
      if (cat.id && existingById.has(cat.id)) {
        await tx.ticketCategory.update({
          where: { id: cat.id },
          data: {
            name: cat.name,
            description: cat.description || null,
            capacity: cat.capacity,
            sortOrder: i,
          },
        });
      } else {
        await tx.ticketCategory.create({
          data: {
            eventId: id,
            name: cat.name,
            description: cat.description || null,
            capacity: cat.capacity,
            sortOrder: i,
          },
        });
      }
    }
  });

  const refreshed = await prisma.ticketCategory.findMany({
    where: { eventId: id },
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { registrations: true } } },
  });

  res.json({
    maxCapacity: maxCapacity ?? null,
    regStartDate: regStartDate || null,
    regEndDate: regEndDate || null,
    categories: refreshed.map((tc) => ({
      id: tc.id,
      name: tc.name,
      description: tc.description,
      capacity: tc.capacity,
      sortOrder: tc.sortOrder,
      registered: tc._count.registrations,
      remaining: Math.max(0, tc.capacity - tc._count.registrations),
    })),
  });
});

// Publish / unpublish / close / cancel event
const statusUpdateSchema = z.object({
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'CANCELLED']),
});

router.patch('/:id/status', async (req, res) => {
  const id = String(req.params.id);
  const existing = await getOwnedEventOr404(id, req.org!.id);
  if (!existing) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  if (existing.status === 'TAKEDOWN') {
    res.status(403).json({
      error: `This event was taken down by an administrator (${existing.takedownReason || 'Policy violation'}) and cannot be published.`,
    });
    return;
  }

  const parsed = statusUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status value.' });
    return;
  }

  if (parsed.data.status === 'PUBLISHED') {
    const ticketCount = await prisma.ticketCategory.count({ where: { eventId: id } });
    if (ticketCount === 0) {
      res.status(400).json({
        error: 'Add at least one ticket category before publishing this event.',
      });
      return;
    }
  }

  const updated = await prisma.event.update({
    where: { id },
    data: { status: parsed.data.status },
    select: { id: true, status: true, slug: true },
  });

  res.json({ event: updated });
});

// Event management: participants list, stats, search, filters, chart data
router.get('/:id/participants', async (req, res) => {
  const id = String(req.params.id);
  const ev = await prisma.event.findFirst({
    where: { id, organizationId: req.org!.id },
    include: {
      ticketCategories: {
        orderBy: { sortOrder: 'asc' },
        include: { _count: { select: { registrations: true } } },
      },
    },
  });

  if (!ev) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const ticketCategoryId =
    typeof req.query.ticketCategoryId === 'string' ? req.query.ticketCategoryId : '';
  const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : '';
  const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : '';

  const allRegistrations = await prisma.registration.findMany({
    where: { eventId: id },
    include: { ticketCategory: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  // Compute daily registrations-over-time chart data across all event registrations
  const dailyMap = new Map<string, number>();
  for (const reg of allRegistrations) {
    const day = reg.createdAt.toISOString().slice(0, 10);
    dailyMap.set(day, (dailyMap.get(day) || 0) + 1);
  }
  const registrationsOverTime = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  // Filter participants for table view
  const filtered = allRegistrations.filter((r) => {
    if (ticketCategoryId && r.ticketCategoryId !== ticketCategoryId) return false;
    if (dateFrom) {
      const from = new Date(dateFrom);
      from.setHours(0, 0, 0, 0);
      if (r.createdAt < from) return false;
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      if (r.createdAt > to) return false;
    }
    if (q) {
      const haystack = `${r.participantName} ${r.participantEmail} ${r.participantPhone || ''} ${r.registrationCode}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const categorySum = ev.ticketCategories.reduce((sum, c) => sum + c.capacity, 0);
  const totalCapacity = ev.maxCapacity ?? categorySum;
  const totalRegistrations = allRegistrations.length;

  res.json({
    stats: {
      totalRegistrations,
      totalCapacity,
      seatsRemaining: Math.max(0, totalCapacity - totalRegistrations),
      perCategory: ev.ticketCategories.map((tc) => ({
        id: tc.id,
        name: tc.name,
        capacity: tc.capacity,
        registered: tc._count.registrations,
        remaining: Math.max(0, tc.capacity - tc._count.registrations),
      })),
      registrationsOverTime,
    },
    formSchema: parseJsonSafe<FormFieldConfig[]>(ev.formSchema, []),
    participants: filtered.map((r) => ({
      id: r.id,
      registrationCode: r.registrationCode,
      ticketCategoryId: r.ticketCategoryId,
      ticketCategoryName: r.ticketCategory.name,
      participantName: r.participantName,
      participantEmail: r.participantEmail,
      participantPhone: r.participantPhone,
      formData: parseJsonSafe<Record<string, unknown>>(r.formData, {}),
      emailStatus: r.emailStatus,
      createdAt: r.createdAt,
    })),
  });
});

function escapeCsvCell(val: unknown): string {
  const str = Array.isArray(val) ? val.join('; ') : val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Export participants (all dynamic fields included) as CSV
router.get('/:id/participants/export', async (req, res) => {
  const id = String(req.params.id);
  const ev = await prisma.event.findFirst({
    where: { id, organizationId: req.org!.id },
  });

  if (!ev) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const registrations = await prisma.registration.findMany({
    where: { eventId: id },
    include: { ticketCategory: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const formFields = parseJsonSafe<FormFieldConfig[]>(ev.formSchema, []);
  const headers = [
    'Registration ID',
    'Ticket Category',
    'Participant Name',
    'Participant Email',
    'Participant Phone',
    'Registered At',
    ...formFields.map((f) => f.label),
  ];

  const rows = registrations.map((r) => {
    const parsedData = parseJsonSafe<Record<string, unknown>>(r.formData, {});
    return [
      r.registrationCode,
      r.ticketCategory.name,
      r.participantName,
      r.participantEmail,
      r.participantPhone || '',
      r.createdAt.toISOString(),
      ...formFields.map((f) => parsedData[f.key] ?? ''),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="participants-${ev.slug}.csv"`
  );
  res.send(csv);
});

export default router;
