import 'dotenv/config';
import QRCode from 'qrcode';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/auth';
import { createDefaultLandingConfig, FormFieldConfig } from '../src/lib/defaults';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding EventFlow database...');

  // 1. Platform Admin
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@eventflow.local').toLowerCase();
  const adminPass = process.env.ADMIN_PASSWORD || 'AdminPassword123!';
  await prisma.admin.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'Platform Administrator',
      passwordHash: await hashPassword(adminPass),
    },
  });

  // 2. Demo Organizations
  const orgPasswordHash = await hashPassword('DemoOrg123!');

  const techSpark = await prisma.organization.upsert({
    where: { email: 'events@techspark.org' },
    update: {},
    create: {
      name: 'TechSpark Community',
      email: 'events@techspark.org',
      phone: '+91 98765 43210',
      passwordHash: orgPasswordHash,
      description:
        'A student & developer collective hosting annual tech conferences, hands-on workshops, and hackathons.',
      isActive: true,
    },
  });

  await prisma.organization.upsert({
    where: { email: 'club@campuscode.edu' },
    update: {},
    create: {
      name: 'Campus Code Club',
      email: 'club@campuscode.edu',
      phone: '+91 91234 56789',
      passwordHash: orgPasswordHash,
      description: 'University engineering society focused on open source and competitive coding.',
      isActive: true,
    },
  });

  // 3. Seed TechFest 2027 (Published)
  const existingTechFest = await prisma.event.findUnique({
    where: { slug: 'techfest-2027' },
  });

  if (!existingTechFest) {
    const landing = createDefaultLandingConfig({
      title: 'TechFest 2027',
      description:
        'Join 500+ builders, students, and engineering leaders for a full day of talks, live demos, and career networking.',
      venue: 'Main Auditorium, Innovation Campus, Bengaluru',
      mode: 'HYBRID',
      meetingLink: 'https://meet.google.com/techfest-2027-live',
      organizerName: 'TechSpark Community',
      contactEmail: 'events@techspark.org',
      contactPhone: '+91 98765 43210',
    });

    landing.heroSubheading =
      'A full-day developer summit featuring AI engineering talks, live full-stack workshops, and networking — completely free to attend.';
    landing.highlights = [
      '100% Free Admission with QR Pass',
      '6 Industry Speakers & Live Demos',
      'Participation Certificate & Swag',
    ];

    const formSchema: FormFieldConfig[] = [
      {
        id: 'fld-full-name',
        key: 'full_name',
        label: 'Full Name',
        type: 'short_text',
        required: true,
        placeholder: 'Aarav Sharma',
        minLength: 2,
        maxLength: 100,
      },
      {
        id: 'fld-email',
        key: 'email',
        label: 'Email Address',
        type: 'email',
        required: true,
        placeholder: 'aarav@example.com',
      },
      {
        id: 'fld-phone',
        key: 'phone',
        label: 'Phone Number',
        type: 'phone',
        required: true,
        placeholder: '+91 98765 43210',
      },
      {
        id: 'fld-college',
        key: 'college_university',
        label: 'College / University / Company',
        type: 'short_text',
        required: true,
        placeholder: 'e.g. RV College of Engineering',
      },
      {
        id: 'fld-course',
        key: 'course_branch',
        label: 'Course / Branch / Role',
        type: 'short_text',
        required: false,
        placeholder: 'e.g. B.Tech CSE or Software Engineer',
      },
      {
        id: 'fld-year',
        key: 'year_of_study',
        label: 'Experience / Year of Study',
        type: 'dropdown',
        required: true,
        options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Working Professional'],
      },
      {
        id: 'fld-tracks',
        key: 'preferred_tracks',
        label: 'Tracks of Interest',
        type: 'checkbox',
        required: false,
        options: ['Full-Stack Web', 'AI & LLMs', 'Cloud & DevOps', 'Open Source'],
      },
    ];

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);

    const regEnd = new Date(futureDate);
    regEnd.setDate(regEnd.getDate() - 1);

    const techFest = await prisma.event.create({
      data: {
        organizationId: techSpark.id,
        title: 'TechFest 2027',
        slug: 'techfest-2027',
        description:
          'Join 500+ builders, students, and engineering leaders for a full day of talks, live demos, and career networking.',
        category: 'Conference',
        eventDate: futureDate,
        startTime: '09:30 AM',
        endTime: '05:30 PM',
        mode: 'HYBRID',
        venue: 'Main Auditorium, Innovation Campus, Bengaluru',
        meetingLink: 'https://meet.google.com/techfest-2027-live',
        organizerName: 'TechSpark Community',
        contactEmail: 'events@techspark.org',
        contactPhone: '+91 98765 43210',
        maxCapacity: 250,
        regStartDate: new Date(Date.now() - 7 * 86400000),
        regEndDate: regEnd,
        status: 'PUBLISHED',
        landingConfig: JSON.stringify(landing),
        formSchema: JSON.stringify(formSchema),
        ticketCategories: {
          create: [
            {
              name: 'Student Pass',
              description: 'Free pass for college & university students',
              capacity: 150,
              sortOrder: 0,
            },
            {
              name: 'General Pass',
              description: 'Open admission for professionals & enthusiasts',
              capacity: 80,
              sortOrder: 1,
            },
            {
              name: 'VIP / Mentor Pass',
              description: 'Front-row seating & speaker lounge access',
              capacity: 20,
              sortOrder: 2,
            },
          ],
        },
      },
      include: { ticketCategories: true },
    });

    // Seed sample registrations across recent days for dashboard & chart
    const sampleParticipants = [
      {
        code: 'REG-TECH-101A',
        name: 'Riya Patel',
        email: 'riya.patel@example.com',
        phone: '+91 98111 22334',
        college: 'NIT Surathkal',
        year: '3rd Year',
        catIdx: 0,
        daysAgo: 3,
      },
      {
        code: 'REG-TECH-102B',
        name: 'Kabir Verma',
        email: 'kabir.verma@example.com',
        phone: '+91 98222 33445',
        college: 'Addon Shareware Pvt Ltd',
        year: 'Working Professional',
        catIdx: 1,
        daysAgo: 2,
      },
      {
        code: 'REG-TECH-103C',
        name: 'Meera Iyer',
        email: 'meera.iyer@example.com',
        phone: '+91 98333 44556',
        college: 'IIIT Bangalore',
        year: '4th Year',
        catIdx: 0,
        daysAgo: 1,
      },
      {
        code: 'REG-TECH-104D',
        name: 'Arjun Nair',
        email: 'arjun.nair@example.com',
        phone: '+91 98444 55667',
        college: 'CloudScale Labs',
        year: 'Working Professional',
        catIdx: 2,
        daysAgo: 0,
      },
    ];

    for (const sp of sampleParticipants) {
      const cat = techFest.ticketCategories[sp.catIdx];
      const qrDataUrl = await QRCode.toDataURL(
        JSON.stringify({ code: sp.code, event: techFest.slug, name: sp.name }),
        { width: 200, margin: 1 }
      );
      await prisma.registration.create({
        data: {
          registrationCode: sp.code,
          eventId: techFest.id,
          ticketCategoryId: cat.id,
          participantName: sp.name,
          participantEmail: sp.email,
          participantPhone: sp.phone,
          formData: JSON.stringify({
            full_name: sp.name,
            email: sp.email,
            phone: sp.phone,
            college_university: sp.college,
            year_of_study: sp.year,
            preferred_tracks: ['Full-Stack Web', 'AI & LLMs'],
          }),
          qrDataUrl,
          emailStatus: 'LOGGED',
          createdAt: new Date(Date.now() - sp.daysAgo * 86400000),
        },
      });
    }
  }

  // 4. Seed a Past Event for TechSpark so Past Events tab is populated
  const existingPast = await prisma.event.findUnique({
    where: { slug: 'winter-hackathon-2025' },
  });
  if (!existingPast) {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 45);
    const pastLanding = createDefaultLandingConfig({
      title: 'Winter Hackathon 2025',
      description: '24-hour campus coding sprint building civic & developer tools.',
      venue: 'Innovation Hub, Block C',
      mode: 'OFFLINE',
      organizerName: 'TechSpark Community',
      contactEmail: 'events@techspark.org',
      contactPhone: '+91 98765 43210',
    });

    await prisma.event.create({
      data: {
        organizationId: techSpark.id,
        title: 'Winter Hackathon 2025',
        slug: 'winter-hackathon-2025',
        description: '24-hour campus coding sprint building civic & developer tools.',
        category: 'Hackathon',
        eventDate: pastDate,
        startTime: '09:00 AM',
        endTime: '09:00 AM',
        mode: 'OFFLINE',
        venue: 'Innovation Hub, Block C',
        organizerName: 'TechSpark Community',
        contactEmail: 'events@techspark.org',
        contactPhone: '+91 98765 43210',
        maxCapacity: 100,
        status: 'CLOSED',
        landingConfig: JSON.stringify(pastLanding),
        formSchema: JSON.stringify([
          { id: 'f1', key: 'full_name', label: 'Full Name', type: 'short_text', required: true },
          { id: 'f2', key: 'email', label: 'Email', type: 'email', required: true },
        ]),
        ticketCategories: {
          create: [{ name: 'Hacker Pass', capacity: 100, sortOrder: 0 }],
        },
      },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
