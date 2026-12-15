import { Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { parseEnv } from '../../config/env.js';

const logger = new Logger('TestMail');

const to = process.argv.slice(2).find((arg) => !arg.startsWith('--'));

if (!to) {
  logger.error('Uso: corepack pnpm mail:test <email-de-destino>');
  process.exit(1);
}

const env = parseEnv();
const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,
  ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
});

logger.log(`Servidor: ${env.SMTP_HOST}:${env.SMTP_PORT} · remetente: ${env.MAIL_FROM} · usuário: ${env.SMTP_USER || '(nenhum)'}`);

try {
  await transporter.verify();
  logger.log('Conexão e login SMTP: OK');
  const info = await transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: 'Teste de e-mail do Aconselhamento Bíblico',
    text: 'Se você recebeu esta mensagem, o envio de e-mails do app está funcionando.',
  });

  logger.log(`Enviado. Resposta do servidor: ${info.response}`);
  logger.log('Confira a caixa de entrada e também o spam / lixo eletrônico.');
} catch (error) {
  logger.error(`Falhou: ${(error as Error).message}`);
  process.exitCode = 1;
}
