import nodemailer from 'nodemailer';
import { prisma } from './prisma';

interface ConfirmationEmailInput {
  registrationId: string;
  registrationCode: string;
  participantName: string;
  participantEmail: string;
  eventTitle: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  venue: string;
  ticketCategoryName: string;
  organizerName: string;
  qrDataUrl: string;
  confirmationUrl: string;
}

export async function sendRegistrationConfirmationEmail(
  input: ConfirmationEmailInput
): Promise<{ status: 'SENT' | 'LOGGED' | 'FAILED'; previewUrl?: string }> {
  const formattedDate = input.eventDate.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const subject = `Registration Confirmed: ${input.eventTitle} (${input.registrationCode})`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #4f46e5; color: #ffffff; padding: 24px;">
        <h1 style="margin: 0; font-size: 22px;">You're Registered!</h1>
        <p style="margin: 6px 0 0; opacity: 0.9;">${input.eventTitle}</p>
      </div>
      <div style="padding: 24px; color: #1e293b;">
        <p>Hi <strong>${input.participantName}</strong>,</p>
        <p>Thank you for registering. Your free spot is confirmed with <strong>${input.organizerName}</strong>.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${input.registrationCode}</p>
          <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${input.ticketCategoryName}</p>
          <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${formattedDate} · ${input.startTime} - ${input.endTime}</p>
          <p style="margin: 4px 0;"><strong>Venue / Access:</strong> ${input.venue}</p>
        </div>
        <div style="text-align: center; margin: 20px 0;">
          <p style="font-size: 13px; color: #64748b; margin-bottom: 8px;">Present this QR Code at check-in:</p>
          <img src="${input.qrDataUrl}" alt="Ticket QR Code" width="160" height="160" style="border: 1px solid #e2e8f0; border-radius: 8px;" />
        </div>
        <p style="text-align: center;">
          <a href="${input.confirmationUrl}" style="display: inline-block; background: #4f46e5; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 8px; font-weight: 600;">
            View & Download Ticket
          </a>
        </p>
      </div>
    </div>
  `;

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM || 'EventFlow <noreply@eventflow.local>',
        to: input.participantEmail,
        subject,
        html: htmlBody,
      });

      const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;

      await prisma.emailLog.create({
        data: {
          registrationId: input.registrationId,
          toEmail: input.participantEmail,
          subject,
          htmlBody,
          status: 'SENT',
          previewUrl: previewUrl ?? null,
        },
      });

      return { status: 'SENT', previewUrl };
    } catch (err) {
      console.error('SMTP send error, falling back to sandbox log:', err);
      await prisma.emailLog.create({
        data: {
          registrationId: input.registrationId,
          toEmail: input.participantEmail,
          subject,
          htmlBody,
          status: 'FAILED',
        },
      });
      return { status: 'FAILED' };
    }
  }

  // Sandbox mode when no SMTP credentials are configured
  await prisma.emailLog.create({
    data: {
      registrationId: input.registrationId,
      toEmail: input.participantEmail,
      subject,
      htmlBody,
      status: 'SANDBOX_LOGGED',
    },
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(
      `[Email Sandbox] Confirmation email logged for ${input.participantEmail} (${input.registrationCode})`
    );
  }

  return { status: 'LOGGED' };
}
