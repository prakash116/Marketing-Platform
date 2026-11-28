import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { Injectable, Logger, type OnApplicationShutdown } from "@nestjs/common";
import { createTransport, type Transporter } from "nodemailer";
import { ConfigService } from "../../config/config.service";

export interface SendMailInput {
  to: string | string[];
  subject: string;
  html: string;
  /** Plain-text alternative. Recommended for deliverability. */
  text?: string;
  replyTo?: string;
}

/**
 * One way to send email. Dev/test → SMTP (Mailpit, UI on :8025). Production → Amazon SES v2
 * using the instance role. Choose explicitly with `MAIL_TRANSPORT=smtp|ses`.
 *
 * TODO(notifications): send through the `notifications` queue instead of inline in requests.
 */
@Injectable()
export class MailService implements OnApplicationShutdown {
  private readonly logger = new Logger(MailService.name);
  private readonly from: string;
  private readonly transport: "smtp" | "ses";
  private smtp?: Transporter;
  private ses?: SESv2Client;

  constructor(private readonly config: ConfigService) {
    this.from = config.get("MAIL_FROM");
    this.transport = config.mailTransport;
  }

  async send(input: SendMailInput): Promise<{ messageId: string | undefined }> {
    const to = Array.isArray(input.to) ? input.to : [input.to];
    const messageId =
      this.transport === "ses" ? await this.sendSes(to, input) : await this.sendSmtp(to, input);
    this.logger.log(
      { transport: this.transport, to: to.length, messageId },
      `Mail sent: ${input.subject}`,
    );
    return { messageId };
  }

  private async sendSmtp(to: string[], input: SendMailInput): Promise<string | undefined> {
    this.smtp ??= createTransport({
      host: this.config.get("SMTP_HOST"),
      port: this.config.get("SMTP_PORT"),
      secure: this.config.get("SMTP_SECURE"),
      auth: this.config.get("SMTP_USER")
        ? { user: this.config.get("SMTP_USER"), pass: this.config.get("SMTP_PASS") }
        : undefined,
    });
    const info = (await this.smtp.sendMail({
      from: this.from,
      to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: input.replyTo,
    })) as { messageId?: string };
    return info.messageId;
  }

  private async sendSes(to: string[], input: SendMailInput): Promise<string | undefined> {
    this.ses ??= new SESv2Client({ region: this.config.get("AWS_REGION") });
    const result = await this.ses.send(
      new SendEmailCommand({
        FromEmailAddress: this.from,
        Destination: { ToAddresses: to },
        ReplyToAddresses: input.replyTo ? [input.replyTo] : undefined,
        Content: {
          Simple: {
            Subject: { Data: input.subject, Charset: "UTF-8" },
            Body: {
              Html: { Data: input.html, Charset: "UTF-8" },
              ...(input.text && { Text: { Data: input.text, Charset: "UTF-8" } }),
            },
          },
        },
      }),
    );
    return result.MessageId;
  }

  onApplicationShutdown(): void {
    this.smtp?.close();
    this.ses?.destroy();
  }
}
