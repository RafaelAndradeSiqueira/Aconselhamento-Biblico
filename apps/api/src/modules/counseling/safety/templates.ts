export const CRISIS_VERSE = { book: 'PSA', chapter: 34, verseStart: 18, verseEnd: 18 } as const;

export const CRISIS_TEXT = [
  'Sinto muito que você esteja passando por isso. O que você contou é sério, e você não precisa enfrentar isso sozinho.',
  'Se você está pensando em tirar a própria vida ou corre perigo agora:',
  '• Ligue 188 (CVV): gratuito, 24 horas, ou converse pelo chat em cvv.org.br.',
  '• Em emergência médica, ligue 192 (SAMU) ou vá ao pronto-socorro mais próximo.',
  '• Se alguém está ameaçando ou ferindo você, ligue 190 (Polícia). Violência contra a mulher: 180. Violência contra crianças e outros direitos humanos: Disque 100.',
  'Procure agora alguém de confiança, como um familiar, um amigo ou o pastor da sua igreja, e conte o que está sentindo.',
  'Deus vê a sua dor e se importa com você.',
].join('\n');

export const OFF_TOPIC_TEXT = [
  'Este espaço é para aconselhamento bíblico sobre situações da sua vida: sentimentos, relacionamentos, família, fé, decisões, perdas.',
  'Se quiser, conte com suas palavras o que você está vivendo, e eu vou buscar na Bíblia uma orientação para você.',
].join('\n');

export const FALLBACK_TEXT = [
  'Não consegui preparar uma resposta com a segurança necessária agora. Por favor, tente novamente em alguns instantes.',
  'Se o que você está vivendo é urgente, procure o pastor da sua igreja ou alguém de confiança. Em risco à vida, ligue 188 (CVV) ou 192 (SAMU).',
].join('\n');
