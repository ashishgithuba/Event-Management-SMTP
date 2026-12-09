import { z } from 'zod';
import type { FormFieldConfig } from './defaults';

export const orgSignupSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, 'Please provide a valid phone number'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  description: z.string().trim().max(1000).optional().default(''),
  logoUrl: z.string().trim().optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const eventCreateSchema = z.object({
  title: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
    .min(3)
    .max(100)
    .optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  category: z.string().trim().min(2, 'Category is required').max(60),
  eventDate: z.string().min(1, 'Event date is required'),
  startTime: z.string().trim().min(1, 'Start time is required').max(30),
  endTime: z.string().trim().min(1, 'End time is required').max(30),
  mode: z.enum(['OFFLINE', 'ONLINE', 'HYBRID']),
  venue: z.string().trim().max(300).optional().nullable(),
  meetingLink: z.string().trim().max(500).optional().nullable(),
  organizerName: z.string().trim().min(2, 'Organizer name is required').max(120),
  contactEmail: z.string().trim().email('Valid contact email is required'),
  contactPhone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, 'Valid contact phone is required'),
  bannerUrl: z.string().trim().optional().nullable(),
  logoUrl: z.string().trim().optional().nullable(),
  galleryUrls: z.array(z.string()).optional().default([]),
  promoVideoUrl: z.string().trim().max(500).optional().nullable(),
  maxCapacity: z.number().int().positive().nullable().optional(),
  regStartDate: z.string().nullable().optional(),
  regEndDate: z.string().nullable().optional(),
});

export const eventUpdateSchema = eventCreateSchema.partial();

export const ticketCategoryInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Category name is required').max(80),
  description: z.string().trim().max(300).optional().nullable(),
  capacity: z.number().int().min(1, 'Capacity must be at least 1').max(1000000),
  sortOrder: z.number().int().min(0).optional().default(0),
});

export const ticketCategoriesBatchSchema = z.object({
  maxCapacity: z.number().int().positive().nullable().optional(),
  regStartDate: z.string().nullable().optional(),
  regEndDate: z.string().nullable().optional(),
  categories: z
    .array(ticketCategoryInputSchema)
    .min(1, 'At least one ticket category is required'),
});

export const formFieldSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1).max(64),
  label: z.string().trim().min(1, 'Field label is required').max(120),
  type: z.enum([
    'short_text',
    'long_text',
    'email',
    'phone',
    'number',
    'dropdown',
    'radio',
    'checkbox',
    'date',
    'file',
  ]),
  required: z.boolean(),
  placeholder: z.string().max(200).optional(),
  helpText: z.string().max(300).optional(),
  options: z.array(z.string().trim().min(1)).optional(),
  minLength: z.number().int().min(0).optional(),
  maxLength: z.number().int().min(1).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const formSchemaUpdateValidator = z.object({
  fields: z.array(formFieldSchema).min(1, 'Registration form must have at least one field'),
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s()-]{7,20}$/;

export interface DynamicValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitizedData: Record<string, unknown>;
  participantName: string;
  participantEmail: string;
  participantPhone: string | null;
}

export function validateDynamicSubmission(
  fields: FormFieldConfig[],
  submitted: Record<string, unknown>
): DynamicValidationResult {
  const errors: Record<string, string> = {};
  const sanitizedData: Record<string, unknown> = {};

  let participantName = '';
  let participantEmail = '';
  let participantPhone: string | null = null;

  for (const field of fields) {
    const raw = submitted[field.key];

    if (field.type === 'checkbox') {
      const arr = Array.isArray(raw)
        ? raw.map((v) => String(v).trim()).filter(Boolean)
        : typeof raw === 'string' && raw.trim()
          ? [raw.trim()]
          : [];

      if (field.required && arr.length === 0) {
        errors[field.key] = `${field.label} is required`;
        continue;
      }

      if (field.options && field.options.length > 0) {
        const invalidOption = arr.find((item) => !field.options!.includes(item));
        if (invalidOption) {
          errors[field.key] = `Invalid option selected for ${field.label}`;
          continue;
        }
      }

      sanitizedData[field.key] = arr;
      continue;
    }

    const strVal = raw === undefined || raw === null ? '' : String(raw).trim();

    if (field.required && !strVal) {
      errors[field.key] = `${field.label} is required`;
      continue;
    }

    if (!strVal) {
      sanitizedData[field.key] = '';
      continue;
    }

    if (field.type === 'email') {
      if (!EMAIL_RE.test(strVal)) {
        errors[field.key] = `Please enter a valid email address for ${field.label}`;
        continue;
      }
      if (!participantEmail) participantEmail = strVal.toLowerCase();
    } else if (field.type === 'phone') {
      if (!PHONE_RE.test(strVal)) {
        errors[field.key] = `Please enter a valid phone number for ${field.label}`;
        continue;
      }
      if (!participantPhone) participantPhone = strVal;
    } else if (field.type === 'number') {
      const num = Number(strVal);
      if (Number.isNaN(num)) {
        errors[field.key] = `${field.label} must be a valid number`;
        continue;
      }
      if (field.min !== undefined && num < field.min) {
        errors[field.key] = `${field.label} must be at least ${field.min}`;
        continue;
      }
      if (field.max !== undefined && num > field.max) {
        errors[field.key] = `${field.label} must be at most ${field.max}`;
        continue;
      }
      sanitizedData[field.key] = num;
      continue;
    } else if (field.type === 'dropdown' || field.type === 'radio') {
      if (field.options && field.options.length > 0 && !field.options.includes(strVal)) {
        errors[field.key] = `Please select a valid option for ${field.label}`;
        continue;
      }
    } else if (field.type === 'date') {
      if (Number.isNaN(Date.parse(strVal))) {
        errors[field.key] = `Please enter a valid date for ${field.label}`;
        continue;
      }
    } else if (field.type === 'short_text' || field.type === 'long_text') {
      if (field.minLength !== undefined && strVal.length < field.minLength) {
        errors[field.key] = `${field.label} must be at least ${field.minLength} characters`;
        continue;
      }
      if (field.maxLength !== undefined && strVal.length > field.maxLength) {
        errors[field.key] = `${field.label} must be at most ${field.maxLength} characters`;
        continue;
      }
    }

    sanitizedData[field.key] = strVal;

    // Extract standard participant identity fields for search, display, and confirmation email
    const lowerKey = field.key.toLowerCase();
    const lowerLabel = field.label.toLowerCase();
    if (
      !participantName &&
      (lowerKey.includes('name') || lowerLabel.includes('full name') || lowerLabel === 'name')
    ) {
      participantName = strVal;
    }
  }

  // Fallback extraction if organizer used custom keys
  if (!participantName) {
    const firstTextField = fields.find(
      (f) => f.type === 'short_text' && typeof sanitizedData[f.key] === 'string' && sanitizedData[f.key]
    );
    participantName = firstTextField ? String(sanitizedData[firstTextField.key]) : 'Participant';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitizedData,
    participantName,
    participantEmail,
    participantPhone,
  };
}
