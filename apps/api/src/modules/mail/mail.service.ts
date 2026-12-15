import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { parseEnv } from '../../config/env.js';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const toHtml = (text: string) =>
  `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.6;color:#2b2520;max-width:560px">${escapeHtml(text)
    .split('\n\n')
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>').replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`)
    .join('')}</div>`;

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor() {
    const env = parseEnv();

    this.from = env.MAIL_FROM;
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
    });
  }

  async send(message: MailMessage): Promise<void> {
    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: toHtml(message.text),
      });

      this.logger.log(`E-mail "${message.subject}" aceito pelo SMTP: ${info.messageId} (${info.response})`);
    } catch (error) {
      this.logger.error(`Falha ao enviar e-mail "${message.subject}": ${(error as Error).message}`);
    }
  }
}
