import 'dotenv/config';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('EventFlow API End-to-End Tests', () => {
  const orgAEmail = `org-a-${Date.now()}@test.local`;
  const orgBEmail = `org-b-${Date.now()}@test.local`;
  const agentA = request.agent(app);
  const agentB = request.agent(app);
  const adminAgent = request.agent(app);

  let orgAId = '';
  let eventId = '';
  let eventSlug = '';
  let ticketCategoryId = '';
  let registrationCode = '';

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    if (eventId) {
      await prisma.registration.deleteMany({ where: { eventId } });
      await prisma.event.deleteMany({ where: { id: eventId } });
    }
    await prisma.organization.deleteMany({
      where: { email: { in: [orgAEmail, orgBEmail] } },
    });
    await prisma.$disconnect();
  });

  it('signs up Org A & Org B and hashes passwords', async () => {
    const resA = await agentA.post('/api/auth/signup').send({
      name: 'Alpha Org',
      email: orgAEmail,
      phone: '+91 9876543210',
      password: 'Password123!',
      description: 'Test org A',
    });
    expect(resA.status).toBe(201);
    expect(resA.body.organization.email).toBe(orgAEmail);
    orgAId = resA.body.organization.id;

    const dbOrg = await prisma.organization.findUnique({ where: { id: orgAId } });
    expect(dbOrg?.passwordHash).not.toBe('Password123!');
    expect(dbOrg?.passwordHash.startsWith('$2')).toBe(true);

    const resB = await agentB.post('/api/auth/signup').send({
      name: 'Beta Org',
      email: orgBEmail,
      phone: '+91 9876543211',
      password: 'Password123!',
    });
    expect(resB.status).toBe(201);
  });

  it('creates an event for Org A and blocks Org B from accessing or modifying it', async () => {
    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const createRes = await agentA.post('/api/events').send({
      title: `Summit Test ${Date.now()}`,
      description: 'An end-to-end integration test event with dynamic fields.',
      category: 'Conference',
      eventDate: futureDate,
      startTime: '10:00 AM',
      endTime: '04:00 PM',
      mode: 'OFFLINE',
      venue: 'Test Hall',
      organizerName: 'Alpha Org',
      contactEmail: orgAEmail,
      contactPhone: '+91 9876543210',
      maxCapacity: 2,
    });

    expect(createRes.status).toBe(201);
    eventId = createRes.body.event.id;
    eventSlug = createRes.body.event.slug;
    ticketCategoryId = createRes.body.event.ticketCategories[0].id;

    // Cross-tenant isolation checks (Org B must receive 404)
    const getB = await agentB.get(`/api/events/${eventId}`);
    expect(getB.status).toBe(404);

    const putB = await agentB.put(`/api/events/${eventId}`).send({ title: 'Hacked' });
    expect(putB.status).toBe(404);

    const delB = await agentB.delete(`/api/events/${eventId}`);
    expect(delB.status).toBe(404);
  });

  it('configures dynamic form, tight ticket capacity (1 seat), and publishes event', async () => {
    const formRes = await agentA.put(`/api/events/${eventId}/form-schema`).send({
      fields: [
        { id: 'f1', key: 'full_name', label: 'Full Name', type: 'short_text', required: true, minLength: 2 },
        { id: 'f2', key: 'email', label: 'Email', type: 'email', required: true },
        { id: 'f3', key: 'phone', label: 'Phone', type: 'phone', required: true },
        { id: 'f4', key: 'role', label: 'Role', type: 'dropdown', required: true, options: ['Student', 'Engineer'] },
      ],
    });
    expect(formRes.status).toBe(200);

    const ticketRes = await agentA.put(`/api/events/${eventId}/tickets`).send({
      maxCapacity: 1,
      categories: [{ id: ticketCategoryId, name: 'VIP Test Pass', capacity: 1 }],
    });
    expect(ticketRes.status).toBe(200);

    // Unpublished event is hidden from public
    const hiddenRes = await request(app).get(`/api/public/events/${eventSlug}`);
    expect(hiddenRes.status).toBe(404);

    const pubRes = await agentA
      .patch(`/api/events/${eventId}/status`)
      .send({ status: 'PUBLISHED' });
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.event.status).toBe('PUBLISHED');
  });

  it('validates dynamic form on public registration and enforces seat limits', async () => {
    // Invalid email & dropdown option should fail 400
    const badReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId,
        formData: {
          full_name: 'A',
          email: 'not-an-email',
          phone: '123',
          role: 'InvalidOption',
        },
      });
    expect(badReg.status).toBe(400);
    expect(badReg.body.fieldErrors).toBeTruthy();

    // Valid registration takes the 1 available seat
    const goodReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId,
        formData: {
          full_name: 'Priya Singh',
          email: 'priya@example.com',
          phone: '+91 9876543210',
          role: 'Engineer',
        },
      });
    expect(goodReg.status).toBe(201);
    expect(goodReg.body.registration.registrationCode).toMatch(/^REG-/);
    expect(goodReg.body.registration.qrDataUrl).toContain('data:image/png;base64');
    registrationCode = goodReg.body.registration.registrationCode;

    // Second registration must fail because capacity (1) is exhausted
    const overbookReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId,
        formData: {
          full_name: 'Second User',
          email: 'second@example.com',
          phone: '+91 9876543211',
          role: 'Student',
        },
      });
    expect(overbookReg.status).toBe(409);
  });

  it('exports participants to CSV with dynamic fields', async () => {
    const csvRes = await agentA.get(`/api/events/${eventId}/participants/export`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain(registrationCode);
    expect(csvRes.text).toContain('Priya Singh');
    expect(csvRes.text).toContain('Engineer');
  });

  it('allows admin to take down event and deactivate organization', async () => {
    const loginRes = await adminAgent.post('/api/admin/login').send({
      email: process.env.ADMIN_EMAIL || 'admin@eventflow.local',
      password: process.env.ADMIN_PASSWORD || 'AdminPassword123!',
    });
    expect(loginRes.status).toBe(200);

    const takedownRes = await adminAgent
      .patch(`/api/admin/events/${eventId}/takedown`)
      .send({ action: 'takedown', reason: 'Test moderation' });
    expect(takedownRes.status).toBe(200);
    expect(takedownRes.body.event.status).toBe('TAKEDOWN');

    // Public route hides taken-down event
    const pubCheck = await request(app).get(`/api/public/events/${eventSlug}`);
    expect(pubCheck.status).toBe(404);

    // Deactivating Org A blocks Org A dashboard access
    const toggleRes = await adminAgent.patch(`/api/admin/organizations/${orgAId}/toggle-active`);
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.organization.isActive).toBe(false);

    const meBlocked = await agentA.get('/api/auth/me');
    expect(meBlocked.status).toBe(403);
  });
});
