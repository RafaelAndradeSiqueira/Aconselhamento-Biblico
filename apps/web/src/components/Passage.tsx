import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import type { Chapter, CitationView, VerseText } from '../types';

export function VerseLine({ verses }: { verses: VerseText[] }) {
  return (
    <p className="tira__texto">
      {verses.map((verse) => (
        <span key={verse.number}>
          <sup>{verse.number}</sup>
          {verse.text}{' '}
        </span>
      ))}
    </p>
  );
}

export function PassageSlip({ citation }: { citation: CitationView }) {
  return (
    <figure className="tira">
      <figcaption className="tira__ref">{citation.reference}</figcaption>
      <VerseLine verses={citation.verses} />
      {citation.why && <p className="tira__porque">{citation.why}</p>}
    </figure>
  );
}

export function useVerses(book: string, chapter: number, from: number, to: number) {
  return useQuery({
    queryKey: ['chapter', book, chapter],
    queryFn: () => api<Chapter>(`/bible/${book}/${chapter}`),
    staleTime: Infinity,
    select: (data) => ({
      reference: `${data.bookName} ${chapter}.${from === to ? from : `${from}-${to}`}`,
      verses: data.verses.filter((verse) => verse.number >= from && verse.number <= to),
    }),
  });
}
