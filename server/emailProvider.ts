export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  status: "sent" | "failed" | "skipped";
  provider: string;
  messageId?: string;
  error?: string;
}

export interface EmailProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  send(msg: EmailMessage): Promise<EmailSendResult>;
}

/**
 * Resend HTTP email provider (activated when RESEND_API_KEY and EMAIL_FROM are set).
 * Uses native fetch so it has zero native/SMTP socket issues in Vercel Serverless.
 */
class ResendEmailProvider implements EmailProvider {
  readonly name = "resend";
  readonly isConfigured: boolean;
  private readonly apiKey: string;
  private readonly from: string;

  constructor(apiKey: string, from: string) {
    this.apiKey = apiKey;
    this.from = from;
    this.isConfigured = Boolean(apiKey && from);
  }

  async send(msg: EmailMessage): Promise<EmailSendResult> {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: this.from,
          to: [msg.to],
          subject: msg.subject,
          html: msg.html,
          text: msg.text,
        }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          status: "failed",
          provider: this.name,
          error: body?.message || body?.error || `HTTP ${response.status}`,
        };
      }

      return {
        status: "sent",
        provider: this.name,
        messageId: body?.id,
      };
    } catch (err: any) {
      return {
        status: "failed",
        provider: this.name,
        error: err?.message || "Email transport failed",
      };
    }
  }
}

class UnconfiguredEmailProvider implements EmailProvider {
  readonly name = "unconfigured";
  readonly isConfigured = false;

  async send(): Promise<EmailSendResult> {
    return {
      status: "skipped",
      provider: this.name,
      error: "Email provider not configured (set RESEND_API_KEY and EMAIL_FROM).",
    };
  }
}

export function getEmailProvider(): EmailProvider {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const emailFrom = process.env.EMAIL_FROM?.trim();

  if (resendKey && emailFrom) {
    return new ResendEmailProvider(resendKey, emailFrom);
  }
  return new UnconfiguredEmailProvider();
}
