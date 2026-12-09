import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireOrgAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireOrgAuth, async (req, res) => {
  const orgId = req.org.id;

  const events = await prisma.event.findMany({
    where: { organizationId: orgId },
    include: {
      ticketCategories: {
        select: { id: true, capacity: true },
      },
      _count: {
        select: { registrations: true },
      },
    },
    orderBy: { eventDate: 'asc' },
  });

  const recentRegistrations = await prisma.registration.findMany({
    where: {
      event: { organizationId: orgId },
    },
    include: {
      event: { select: { id: true, title: true, slug: true } },
      ticketCategory: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const enrichedEvents = events.map((ev) => {
    const categorySum = ev.ticketCategories.reduce((sum, c) => sum + c.capacity, 0);
    const totalCapacity = ev.maxCapacity ?? categorySum;
    return {
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      category: ev.category,
      eventDate: ev.eventDate,
      startTime: ev.startTime,
      endTime: ev.endTime,
      mode: ev.mode,
      venue: ev.venue,
      status: ev.status,
      bannerUrl: ev.bannerUrl,
      registrationsCount: ev._count.registrations,
      totalCapacity,
      createdAt: ev.createdAt,
    };
  });

  const upcomingEvents = enrichedEvents.filter(
    (ev) => new Date(ev.eventDate) >= startOfToday
  );
  const pastEvents = enrichedEvents
    .filter((ev) => new Date(ev.eventDate) < startOfToday)
    .reverse();

  const totalRegistrations = enrichedEvents.reduce(
    (sum, ev) => sum + ev.registrationsCount,
    0
  );
  const activeEvents = enrichedEvents.filter((ev) => ev.status === 'PUBLISHED').length;

  res.json({
    stats: {
      totalEvents: enrichedEvents.length,
      activeEvents,
      totalRegistrations,
    },
    upcomingEvents,
    pastEvents,
    allEvents: enrichedEvents,
    recentRegistrations: recentRegistrations.map((r) => ({
      id: r.id,
      registrationCode: r.registrationCode,
      participantName: r.participantName,
      participantEmail: r.participantEmail,
      ticketCategoryName: r.ticketCategory.name,
      eventTitle: r.event.title,
      eventId: r.event.id,
      createdAt: r.createdAt,
    })),
  });
});

export default router;
