import { useEffect, useState } from 'react';
import type { Stage } from '../types';
import { useVerses } from './Passage';

const STAGES: Array<{ id: Stage; text: string; light: number }> = [
  { id: 'triagem', text: 'Recebi o que você escreveu.', light: 0.12 },
  { id: 'entendendo', text: 'Lendo com atenção o que você está vivendo…', light: 0.3 },
  { id: 'buscando', text: 'Procurando passagens da Bíblia que falam disso…', light: 0.52 },
  { id: 'escrevendo', text: 'Escrevendo a resposta para você…', light: 0.76 },
  { id: 'conferindo', text: 'Conferindo cada versículo citado…', light: 0.94 },
];

export function Dawn({ stage, since }: { stage: Stage | null; since: string }) {
  const index = Math.max(
    0,
    STAGES.findIndex((item) => item.id === stage),
  );
  const current = STAGES[index]!;
  const verse = useVerses('PSA', 130, 5, 6);
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.round((Date.now() - new Date(since).getTime()) / 1000)));

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(Math.max(0, Math.round((Date.now() - new Date(since).getTime()) / 1000))), 1000);

    return () => window.clearInterval(timer);
  }, [since]);

  return (
    <section className="aurora" style={{ '--luz': current.light } as React.CSSProperties} aria-live="polite" aria-busy="true">
      <div className="aurora__conteudo">
        <p className="aurora__etapa">{current.text}</p>
        <p className="aurora__tempo">
          {seconds < 90
            ? `${seconds} s · costuma levar até um minuto e meio. Você pode sair desta página: a resposta fica salva.`
            : `${seconds} s · está demorando mais que o normal, mas continuo trabalhando.`}
        </p>
        <ol className="aurora__etapas" aria-label={`Etapa ${index + 1} de ${STAGES.length}`}>
          {STAGES.map((item, position) => (
            <li key={item.id} data-feita={position <= index} />
          ))}
        </ol>
      </div>
      {verse.data && (
        <blockquote className="aurora__versiculo" aria-hidden="true">
          {verse.data.verses.map((item) => item.text).join(' ')} <cite>{verse.data.reference}</cite>
        </blockquote>
      )}
    </section>
  );
}
