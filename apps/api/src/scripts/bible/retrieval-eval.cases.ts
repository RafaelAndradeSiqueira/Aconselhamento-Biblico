import type { ThemeSlug } from '../../modules/bible/themes.js';

export interface RetrievalCase {
  id: string;
  relato: string;
  rewritten: string;
  themes: ThemeSlug[];
  expected: string[];
}

export const RETRIEVAL_CASES: RetrievalCase[] = [
  {
    id: 'ansiedade-financeira',
    relato: 'Estou muito ansioso com o desemprego, não sei como vou pagar as contas do mês e não consigo dormir.',
    rewritten: 'confiar em Deus na falta de dinheiro e de emprego; não andar ansioso pelo sustento; Deus supre as necessidades',
    themes: ['ansiedade', 'financas'],
    expected: ['MAT.6.25-34', 'LUK.12.22-34', 'PHP.4.4-9', 'PHP.4.10-14', 'PHP.4.15-20', 'PSA.37.1-11'],
  },
  {
    id: 'luto',
    relato: 'Meu pai morreu semana passada e sinto um vazio enorme, não sei como seguir em frente.',
    rewritten: 'consolo de Deus no luto pela morte de alguém querido; esperança da ressurreição; Deus perto dos que choram',
    themes: ['sofrimento', 'tristeza', 'esperanca'],
    expected: ['ISA.25.6-9', 'JHN.20.11-18', 'PSA.34.15-22', 'PSA.23.1-6', 'ROM.8.31-39', 'JHN.16.16-24', 'PSA.56.8-13', 'JOB.19.23-29', 'PSA.103.15-22'],
  },
  {
    id: 'culpa-traicao',
    relato: 'Traí a confiança da minha esposa e me sinto um lixo. Acho que Deus nunca vai me perdoar.',
    rewritten: 'culpa e arrependimento por um pecado grave; perdão de Deus para quem confessa; Deus não despreza o coração arrependido',
    themes: ['culpa', 'perdao'],
    expected: ['PSA.51.1-9', 'PSA.51.10-12', 'PSA.51.13-19', 'PSA.32.1-5', '1TI.1.12-17', 'ROM.8.1-11', 'PSA.103.6-14', 'JHN.21.15-19'],
  },
  {
    id: 'medo-cirurgia',
    relato: 'Vou fazer uma cirurgia de risco semana que vem e estou com muito medo do que pode acontecer.',
    rewritten: 'medo diante de perigo e incerteza; Deus é refúgio e está presente; não temer',
    themes: ['medo', 'fe'],
    expected: ['PSA.46.1-7', 'PSA.91.1-8', 'PSA.56.1-7', 'PSA.23.1-6', 'ISA.35.1-4', 'JHN.14.25-31', 'PSA.34.1-10', 'DEU.31.1-8'],
  },
  {
    id: 'solidao',
    relato: 'Me mudei de cidade, não conheço ninguém e passo os fins de semana sozinho. Me sinto invisível.',
    rewritten: 'solidão e sensação de abandono; Deus não deixa órfãos e está presente; Deus vê quem se sente esquecido',
    themes: ['solidao', 'tristeza'],
    expected: ['JHN.14.15-24', 'PSA.31.19-24', 'PSA.102.12-22', 'PSA.42.1-5', 'PSA.31.9-18', 'MAT.28.16-20', 'PSA.102.1-11'],
  },
  {
    id: 'esgotamento',
    relato: 'Estou esgotado, sem forças para nada, não tenho ânimo nem para sair da cama.',
    rewritten: 'esgotamento e desânimo profundo; Deus cuida de quem está sem forças; esperança para a alma abatida',
    themes: ['tristeza', 'sofrimento'],
    expected: ['1KI.19.1-8', 'PSA.42.6-11', 'PSA.43.1-5', 'PSA.40.1-5', 'ISA.35.1-4', 'PSA.61.1-8', 'ISA.40.27-31', 'MAT.11.25-30'],
  },
  {
    id: 'magoa-familia',
    relato: 'Minha irmã falou mal de mim para a família toda e eu não consigo perdoar. Tenho vontade de me vingar.',
    rewritten: 'dificuldade de perdoar quem nos ofendeu; não se vingar; perdão e reconciliação na família',
    themes: ['perdao', 'relacionamentos', 'familia'],
    expected: ['ROM.12.17-21', 'MAT.6.9-15', 'PRO.20.16-23', 'LEV.19.17-18', 'GEN.50.15-21', 'PRO.17.7-13'],
  },
  {
    id: 'proposito',
    relato: 'Tenho 35 anos e sinto que minha vida não tem sentido, trabalho só para pagar contas.',
    rewritten: 'falta de sentido e propósito na vida; viver para Cristo; o que realmente importa',
    themes: ['proposito'],
    expected: ['PHP.1.19-26', 'PHP.3.12-16', 'ROM.12.1-2', 'MAT.22.34-40', 'PSA.90.13-17', 'JHN.15.1-8', 'LUK.12.13-21', 'PSA.90.1-12'],
  },
  {
    id: 'tentacao-vicio',
    relato: 'Estou lutando contra a pornografia há anos. Prometo parar e sempre volto.',
    rewritten: 'luta contra tentação e pecado repetido; desejo de mudar e fracasso; vitória pelo Espírito e perdão',
    themes: ['tentacao', 'culpa'],
    expected: ['ROM.7.14-25', 'ROM.8.1-11', 'ROM.13.11-14', 'ROM.12.1-2', 'PSA.51.10-12'],
  },
  {
    id: 'brigas-casamento',
    relato: 'Eu e meu marido brigamos o tempo todo, qualquer coisa vira discussão e gritaria.',
    rewritten: 'brigas e conflitos no casamento; palavras que ferem; resposta branda e amor paciente',
    themes: ['relacionamentos', 'familia'],
    expected: ['PRO.15.1-7', 'PRO.12.15-23', 'PHP.2.1-4', 'ROM.12.9-16', 'PRO.17.14-20', 'PRO.15.16-23'],
  },
  {
    id: 'duvida-oracao',
    relato: 'Orei tanto pela cura da minha mãe e ela não melhorou. Estou duvidando se Deus me ouve.',
    rewritten: 'dúvida se Deus ouve a oração diante do sofrimento; Deus age para o bem; confiar sem entender',
    themes: ['fe', 'sofrimento'],
    expected: ['ROM.8.26-30', 'JOB.23.10-17', 'MAT.26.36-46', 'PSA.86.1-10', 'LUK.11.5-13', 'PSA.31.19-24', 'JHN.20.24-29'],
  },
  {
    id: 'crises-ansiedade',
    relato: 'Tenho crises de ansiedade, meu coração dispara e fico pensando no pior o tempo todo.',
    rewritten: 'ansiedade e preocupação constante; paz de Deus que guarda o coração; entregar as preocupações a Deus',
    themes: ['ansiedade'],
    expected: ['PHP.4.4-9', 'JHN.14.1-4', 'JHN.14.25-31', 'PSA.55.16-23', 'PSA.46.8-11', 'ISA.26.1-6', 'MAT.6.25-34', 'PSA.62.1-7', 'PSA.94.12-23'],
  },
];
