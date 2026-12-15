import type { CounselingResult } from '../types';
import { PassageSlip, VerseLine } from './Passage';

const paragraphs = (text: string) =>
  text
    .split(/\n{2,}|\n(?=\d\))/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => <p key={index}>{paragraph}</p>);

const HOTLINES = [
  { number: '188', label: 'CVV · 24 horas, gratuito' },
  { number: '192', label: 'SAMU · emergência médica' },
  { number: '190', label: 'Polícia · se alguém ameaça você' },
];

export function Answer({ result, attribution }: { result: CounselingResult; attribution: string }) {
  if (result.kind === 'crisis') {
    return (
      <section className="crise" aria-labelledby="crise-titulo">
        <h2 id="crise-titulo">Sua vida importa. Procure ajuda agora.</h2>
        <div className="crise__linhas">
          {result.text
            .split('\n')
            .filter((line) => !line.startsWith('•'))
            .map((line) => (
              <p key={line}>{line}</p>
            ))}
        </div>
        <div className="crise__telefones">
          {HOTLINES.map((hotline) => (
            <a key={hotline.number} className="telefone" href={`tel:${hotline.number}`}>
              <strong>{hotline.number}</strong>
              <span>{hotline.label}</span>
            </a>
          ))}
        </div>
        <p>
          Também há chat do CVV em{' '}
          <a href="https://cvv.org.br" target="_blank" rel="noreferrer">
            cvv.org.br
          </a>
          . Violência contra a mulher: <a href="tel:180">180</a>. Violência contra crianças e outros direitos humanos: <a href="tel:100">Disque 100</a>.
        </p>
        {result.verse && (
          <div className="tiras">
            <PassageSlip citation={result.verse} />
          </div>
        )}
      </section>
    );
  }

  if (result.kind === 'off_topic' || result.kind === 'fallback') {
    return <div className="nota">{result.text}</div>;
  }

  if (result.kind === 'followup') {
    return (
      <article className="carta">
        <div className="carta__parte">{paragraphs(result.answer)}</div>
        {result.citations.length > 0 && (
          <div className="carta__parte">
            <h3 className="carta__rotulo">Passagens</h3>
            <div className="tiras">
              {result.citations.map((citation) => (
                <PassageSlip key={citation.passageId} citation={citation} />
              ))}
            </div>
          </div>
        )}
        {result.citations.length > 0 && <p className="carta__fonte">{attribution}</p>}
      </article>
    );
  }

  return (
    <article className="carta">
      <section className="carta__parte">
        <h3 className="carta__rotulo">Compreensão</h3>
        {paragraphs(result.understanding)}
      </section>
      <section className="carta__parte">
        <h3 className="carta__rotulo">Orientação bíblica</h3>
        {paragraphs(result.guidance)}
      </section>
      <section className="carta__parte">
        <h3 className="carta__rotulo">Passagens</h3>
        <div className="tiras">
          {result.citations.map((citation) => (
            <PassageSlip key={citation.passageId} citation={citation} />
          ))}
        </div>
      </section>
      <section className="carta__parte">
        <h3 className="carta__rotulo">Para os próximos dias</h3>
        {paragraphs(result.application)}
      </section>
      <section className="carta__parte">
        <h3 className="carta__rotulo">Encorajamento</h3>
        <div className="carta__encorajamento">{paragraphs(result.encouragement)}</div>
      </section>
      <p className="carta__fonte">{attribution}</p>
    </article>
  );
}

export { VerseLine };
