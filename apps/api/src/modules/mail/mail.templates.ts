import type { MailMessage } from './mail.service.js';

const SIGNATURE = '\n\nAconselhamento Bíblico: projeto pessoal, gratuito e sem fins comerciais, sem vínculo com a Convenção Batista Brasileira.';

export const verifyEmailMail = (to: string, name: string, link: string): MailMessage => ({
  to,
  subject: 'Confirme seu e-mail',
  text: `Olá, ${name}!\n\nPara ativar sua conta, confirme seu e-mail neste link (válido por 24 horas):\n${link}\n\nSe não foi você que se cadastrou, ignore esta mensagem.${SIGNATURE}`,
});

export const accountExistsMail = (to: string, name: string, loginLink: string, resetLink: string): MailMessage => ({
  to,
  subject: 'Você já tem uma conta',
  text: `Olá, ${name}!\n\nAlguém tentou criar uma conta com este e-mail, mas você já tem cadastro.\n\nPara entrar: ${loginLink}\nEsqueceu a senha? ${resetLink}\n\nSe não foi você, ignore esta mensagem.${SIGNATURE}`,
});

export const resetPasswordMail = (to: string, name: string, link: string): MailMessage => ({
  to,
  subject: 'Redefinir sua senha',
  text: `Olá, ${name}!\n\nPara criar uma nova senha, use este link (válido por 1 hora):\n${link}\n\nSe não foi você que pediu, ignore esta mensagem: sua senha continua a mesma.${SIGNATURE}`,
});

export const accountDeletedMail = (to: string, name: string): MailMessage => ({
  to,
  subject: 'Sua conta foi excluída',
  text: `Olá, ${name}.\n\nSua conta e todas as suas conversas foram excluídas, como você pediu. Não guardamos cópia dos seus relatos.\n\nQue Deus abençoe você.${SIGNATURE}`,
});
