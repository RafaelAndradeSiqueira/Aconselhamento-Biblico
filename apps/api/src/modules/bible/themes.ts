export const THEMES = {
  ansiedade: 'Ansiedade e preocupação',
  medo: 'Medo e insegurança',
  perdao: 'Perdão',
  relacionamentos: 'Amor e relacionamentos',
  fe: 'Fé e confiança em Deus',
  familia: 'Família',
  financas: 'Finanças',
  sofrimento: 'Sofrimento e luto',
  proposito: 'Propósito de vida',
  esperanca: 'Esperança',
  culpa: 'Culpa e arrependimento',
  solidao: 'Solidão',
  tristeza: 'Tristeza e desânimo',
  tentacao: 'Tentação',
} as const;

export type ThemeSlug = keyof typeof THEMES;

export const THEME_SLUGS = Object.keys(THEMES) as [ThemeSlug, ...ThemeSlug[]];
