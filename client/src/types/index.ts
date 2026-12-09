export interface Organization {
  id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string | null;
  description: string | null;
  isActive: boolean;
}

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'CANCELLED' | 'TAKEDOWN';
export type EventMode = 'OFFLINE' | 'ONLINE' | 'HYBRID';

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

export interface TicketCategory {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  sortOrder: number;
  registered: number;
  remaining: number;
}

export interface EventSummary {
  id: string;
  title: string;
  slug: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: string | null;
  status: EventStatus;
  bannerUrl: string | null;
  registrationsCount: number;
  totalCapacity: number;
  createdAt: string;
}

export interface EventDetail {
  id: string;
  organizationId: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: string | null;
  meetingLink: string | null;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  galleryUrls: string[];
  promoVideoUrl: string | null;
  maxCapacity: number | null;
  regStartDate: string | null;
  regEndDate: string | null;
  status: EventStatus;
  takedownReason: string | null;
  landingConfig: LandingConfig;
  formSchema: FormFieldConfig[];
  ticketCategories: TicketCategory[];
  registrationsCount: number;
}

export interface DashboardData {
  stats: {
    totalEvents: number;
    activeEvents: number;
    totalRegistrations: number;
  };
  upcomingEvents: EventSummary[];
  pastEvents: EventSummary[];
  allEvents: EventSummary[];
  recentRegistrations: Array<{
    id: string;
    registrationCode: string;
    participantName: string;
    participantEmail: string;
    ticketCategoryName: string;
    eventTitle: string;
    eventId: string;
    createdAt: string;
  }>;
}

export interface ParticipantRecord {
  id: string;
  registrationCode: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string | null;
  formData: Record<string, unknown>;
  emailStatus: string;
  createdAt: string;
}

export interface EventParticipantsResponse {
  stats: {
    totalRegistrations: number;
    totalCapacity: number;
    seatsRemaining: number;
    perCategory: Array<{
      id: string;
      name: string;
      capacity: number;
      registered: number;
      remaining: number;
    }>;
    registrationsOverTime: Array<{ date: string; count: number }>;
  };
  formSchema: FormFieldConfig[];
  participants: ParticipantRecord[];
}

export interface PublicEventResponse {
  event: {
    id: string;
    title: string;
    slug: string;
    description: string;
    category: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    mode: EventMode;
    venue: string | null;
    meetingLink: string | null;
    organizerName: string;
    contactEmail: string;
    contactPhone: string;
    bannerUrl: string | null;
    logoUrl: string | null;
    galleryUrls: string[];
    promoVideoUrl: string | null;
    status: EventStatus;
    regStartDate: string | null;
    regEndDate: string | null;
    maxCapacity: number;
    totalRegistered: number;
    totalRemaining: number;
    registrationState: { open: boolean; reason: string | null };
    organization: {
      name: string;
      logoUrl: string | null;
      description: string | null;
    };
    landingConfig: LandingConfig;
    formSchema: FormFieldConfig[];
    ticketCategories: Array<{
      id: string;
      name: string;
      description: string | null;
      capacity: number;
      registered: number;
      remaining: number;
    }>;
  };
}
