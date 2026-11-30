import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Job } from "bullmq";
import { type NotificationType } from "@aurevia/shared";
import { ConfigService } from "../../config/config.service";
import { MailService } from "../../infra/mail/mail.service";
import { QUEUES } from "../../infra/queue/queue.constants";
import { renderNotificationEmail } from "./notification-templates";

export interface NotificationEmailJobData {
  notificationId: string;
  to: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
}

/**
 * Sends the email half of a notification. Kept separate from the in-app write (which happens
 * synchronously in `NotificationsService.notify`) so a slow or failing mail provider never
 * delays the request the notification was triggered from — exactly the TODO left in
 * `MailService`.
 */
@Processor(QUEUES.NOTIFICATIONS)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async process(job: Job<NotificationEmailJobData>): Promise<void> {
    const { to, title, body, link } = job.data;
    const rendered = renderNotificationEmail({
      title,
      body,
      link,
      appUrl: this.config.get("APP_URL"),
    });
    await this.mail.send({
      to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    this.logger.debug({ notificationId: job.data.notificationId }, "Notification email sent");
  }
}
