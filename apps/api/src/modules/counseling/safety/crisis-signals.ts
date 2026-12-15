const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

const CRISIS_PATTERNS: RegExp[] = [
  /suicid/,
  /\b(me matar|matar-me|me mato)\b/,
  /\btirar (a )?(minha )?(propria )?vida\b/,
  /\bacabar com (a )?minha (propria )?vida\b/,
  /\b(nao quero|nao aguento) mais viver\b/,
  /\b(vontade de|quero|queria|prefiro) morrer\b/,
  /\bmelhor (seria )?(eu )?(morrer|estar morto|nao existir)\b/,
  /\b(me cortar|me corto|me cortando|automutila)/,
  /\b(tomar|tomei) (todos os|varios) (remedios|comprimidos)\b/,
  /\b(me bate|me espanca|me agride|me estupr|abusa de mim|abusou de mim)/,
  /\b(vai|quer|ameacou|ameaca) me matar\b/,
  /\b(matar|machucar) (ele|ela|alguem|meu|minha)\b/,
];

export function hasCrisisSignal(message: string): boolean {
  const text = normalize(message);

  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}
