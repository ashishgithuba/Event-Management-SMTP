import crypto from 'crypto';

export type LandingTemplate = 'modern' | 'summit' | 'editorial';
export type FontChoice = 'sans' | 'display' | 'serif';

export type SectionType =
  | 'about'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faqs'
  | 'contact';

export interface LandingSection {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  data: Record<string, unknown>;
}

export interface LandingConfig {
  template: LandingTemplate;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  font: FontChoice;
  heroHeading: string;
  heroSubheading: string;
  ctaText: string;
  showHighlights: boolean;
  highlights: string[];
  sections: LandingSection[];
}

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file';

export interface FormFieldConfig {
  id: string;
  key: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[];
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}

export function createDefaultLandingConfig(event: {
  title: string;
  description: string;
  venue?: string | null;
  mode?: string;
  meetingLink?: string | null;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
}): LandingConfig {
  return {
    template: 'modern',
    primaryColor: '#4f46e5',
    accentColor: '#0ea5e9',
    backgroundColor: '#ffffff',
    font: 'sans',
    heroHeading: event.title,
    heroSubheading:
      event.description.length > 140
        ? event.description.slice(0, 137) + '...'
        : event.description,
    ctaText: 'Register Now (Free)',
    showHighlights: true,
    highlights: [
      'Free entry with instant QR pass',
      'Curated sessions & networking',
      'Certificate / participation confirmation',
    ],
    sections: [
      {
        id: 'sec-about',
        type: 'about',
        title: 'About the Event',
        enabled: true,
        data: {
          content: event.description,
        },
      },
      {
        id: 'sec-schedule',
        type: 'schedule',
        title: 'Event Schedule',
        enabled: true,
        data: {
          items: [
            {
              time: '09:30 AM - 10:15 AM',
              title: 'Check-in & Welcome Coffee',
              description: 'Badge pickup and informal networking.',
            },
            {
              time: '10:15 AM - 11:30 AM',
              title: 'Opening Keynote',
              description: 'Kickoff session with our keynote speaker.',
            },
          ],
        },
      },
      {
        id: 'sec-speakers',
        type: 'speakers',
        title: 'Speakers / Guests',
        enabled: true,
        data: {
          items: [
            {
              name: 'Dr. Ananya Rao',
              role: 'Keynote Speaker',
              organization: 'Tech Innovation Labs',
              bio: 'Engineering leader focused on scalable web platforms.',
              avatarUrl: '',
            },
          ],
        },
      },
      {
        id: 'sec-sponsors',
        type: 'sponsors',
        title: 'Sponsors & Partners',
        enabled: false,
        data: {
          items: [
            {
              name: 'CloudScale Partner',
              tier: 'Gold Sponsor',
              logoUrl: '',
              website: '',
            },
          ],
        },
      },
      {
        id: 'sec-venue',
        type: 'venue',
        title: 'Venue Details',
        enabled: true,
        data: {
          venueName: event.venue || 'Main Auditorium',
          address: event.venue || 'To be announced',
          instructions:
            event.mode === 'ONLINE'
              ? 'Join online via the confirmed link sent after registration.'
              : 'Please carry your QR registration pass at the entrance.',
        },
      },
      {
        id: 'sec-faqs',
        type: 'faqs',
        title: 'Frequently Asked Questions',
        enabled: true,
        data: {
          items: [
            {
              question: 'Is there any registration fee?',
              answer: 'No, all ticket categories for this event are completely free.',
            },
            {
              question: 'How do I receive my pass?',
              answer:
                'Immediately after submitting the form you will see your QR ticket and receive a confirmation email.',
            },
          ],
        },
      },
      {
        id: 'sec-contact',
        type: 'contact',
        title: 'Contact Information',
        enabled: true,
        data: {
          organizerName: event.organizerName,
          email: event.contactEmail,
          phone: event.contactPhone,
          note: 'Reach out to our team for accessibility or group queries.',
        },
      },
    ],
  };
}

export function createDefaultFormSchema(): FormFieldConfig[] {
  return [
    {
      id: 'fld-full-name',
      key: 'full_name',
      label: 'Full Name',
      type: 'short_text',
      required: true,
      placeholder: 'Enter your full name',
      minLength: 2,
      maxLength: 100,
    },
    {
      id: 'fld-email',
      key: 'email',
      label: 'Email Address',
      type: 'email',
      required: true,
      placeholder: 'you@example.com',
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
      id: 'fld-org',
      key: 'college_or_company',
      label: 'College / Company',
      type: 'short_text',
      required: false,
      placeholder: 'Your university or organization',
    },
  ];
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'event';
}

export function generateRegistrationCode(slug: string): string {
  const prefix = slug
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase()
    .padEnd(2, 'E');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `REG-${prefix}-${randomPart}`;
}
