import { Link, Navigate } from 'react-router';
import { PassageSlip, useVerses } from '../components/Passage';
import { useMe, usePublicConfig } from '../session';

export function Home() {
  const me = useMe();
  const config = usePublicConfig();
  const example = useVerses('PHP', 4, 6, 7);

  if (me.data) return <Navigate to="/conversas" replace />;

  return (
    <>
      <section className="abertura">
        <div>
          <h1>
            O que você está <em>vivendo</em>?
          </h1>
          <p className="abertura__texto">
            Conte com suas palavras. Você recebe uma orientação bíblica, com as passagens citadas por inteiro, para ler com calma e voltar quando precisar.
          </p>
          <div className="abertura__acoes">
            <Link to="/cadastro" className="botao">
              Criar conta gratuita
            </Link>
            <Link to="/entrar" className="botao botao--contorno">
              Já tenho conta
            </Link>
          </div>
        </div>
        <div aria-label="Exemplo de passagem citada">
          <p className="exemplo__rotulo">Assim aparece cada passagem na resposta:</p>
          {example.data && (
            <PassageSlip
              citation={{
                passageId: 'PHP.4.6-7',
                reference: example.data.reference,
                verseStart: 6,
                verseEnd: 7,
                why: 'Mostra que a preocupação pode ser levada a Deus em oração, com gratidão, e que a paz dele guarda o coração.',
                verses: example.data.verses,
              }}
            />
          )}
        </div>
      </section>

      <section className="faixa" aria-labelledby="como">
        <h2 id="como">Como funciona</h2>
        <ol className="passos">
          <li>
            <h3>Você conta o que está vivendo</h3>
            <p>Uma preocupação, uma perda, uma culpa, uma decisão difícil. Não precisa dar nomes nem detalhes que identifiquem alguém.</p>
          </li>
          <li>
            <h3>Buscamos passagens que falam disso</h3>
            <p>A busca é feita na Bíblia Livre. O texto dos versículos vem sempre da Bíblia, nunca da memória da inteligência artificial.</p>
          </li>
          <li>
            <h3>Você recebe uma resposta em cinco partes</h3>
            <p>Compreensão, orientação bíblica, passagens, passos para os próximos dias e encorajamento. Depois, pode fazer até duas perguntas sobre ela.</p>
          </li>
        </ol>
      </section>

      <section className="faixa" aria-labelledby="saber">
        <h2 id="saber">Antes de começar</h2>
        <div className="limites">
          <p>
            <strong>Não substitui pessoas</strong>
            As respostas são escritas por inteligência artificial e podem errar. Converse também com o pastor da sua igreja e, se precisar, com um psicólogo ou
            médico.
          </p>
          <p>
            <strong>Tradição batista</strong>
            As orientações seguem a Declaração Doutrinária da Convenção Batista Brasileira, mas o app não tem vínculo com a CBB.
          </p>
          <p>
            <strong>Suas conversas são privadas</strong>
            Ficam cifradas e só você as vê. Você pode apagar uma conversa ou a conta inteira quando quiser.
          </p>
          <p>
            <strong>Gratuito, com limites</strong>
            Sem anúncios e sem fins comerciais. Para manter o app no ar, cada pessoa pode começar até {config.data?.dailyConversationLimit ?? 3} conversas por
            dia.
          </p>
        </div>
      </section>
    </>
  );
}
