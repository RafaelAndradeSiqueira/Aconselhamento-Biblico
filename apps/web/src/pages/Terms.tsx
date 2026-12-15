import { Link } from 'react-router';
import { usePublicConfig } from '../session';

export function Terms() {
  const config = usePublicConfig();

  return (
    <article className="texto-longo">
      <h1>Termos de uso</h1>
      <p className="versao">Versão de {config.data?.termsVersion ?? '…'}</p>

      <h2>O que é este app</h2>
      <p>
        O Aconselhamento Bíblico é um projeto pessoal, gratuito e sem fins comerciais. Você descreve uma situação que está vivendo e recebe uma orientação
        baseada na Bíblia, escrita por inteligência artificial e alinhada à Declaração Doutrinária da Convenção Batista Brasileira (CBB). O app não tem vínculo
        oficial com a CBB nem com qualquer igreja.
      </p>

      <h2>O que ele não é</h2>
      <ul>
        <li>Não substitui o acompanhamento de um pastor, de um psicólogo, de um médico ou de qualquer outro profissional.</li>
        <li>Não é serviço de emergência. Se você corre perigo, ligue 188 (CVV), 192 (SAMU) ou 190 (Polícia).</li>
        <li>
          As respostas são geradas automaticamente e podem conter erros. Leia as passagens citadas, ore e converse com pessoas de confiança antes de decidir
          algo importante.
        </li>
      </ul>

      <h2>Quem pode usar</h2>
      <p>Pessoas com 18 anos ou mais. A conta é pessoal: não compartilhe sua senha.</p>

      <h2>Uso adequado</h2>
      <ul>
        <li>Use o app para falar de situações da sua vida. Pedidos sem relação com isso são recusados.</li>
        <li>Não tente burlar os limites, automatizar o uso nem enviar conteúdo ilegal ou ofensivo.</li>
        <li>Contas usadas de forma abusiva podem ser desativadas.</li>
      </ul>

      <h2>Limites</h2>
      <p>
        Para manter o app gratuito, cada pessoa pode começar até {config.data?.dailyConversationLimit ?? 3} conversas por dia, e cada conversa aceita até{' '}
        {config.data?.maxMessagesPerConversation ?? 3} mensagens (o relato e até duas perguntas). Se o app atingir o limite de uso do mês, novos envios ficam
        pausados até o mês seguinte, e as conversas existentes continuam disponíveis.
      </p>

      <h2>Textos bíblicos</h2>
      <p>
        Os versículos são da Bíblia Livre (2018), de Diego Santos, Mario Sérgio e Marco Teles, sob a licença Creative Commons Atribuição 3.0 Brasil. Eles vêm
        sempre da base bíblica do app, nunca da memória da inteligência artificial.
      </p>

      <h2>Seus dados</h2>
      <p>
        O tratamento dos seus dados está descrito na <Link to="/privacidade">política de privacidade</Link>. Você pode apagar uma conversa ou excluir sua conta
        a qualquer momento.
      </p>

      <h2>Mudanças e encerramento</h2>
      <p>
        Estes termos podem mudar; mudanças importantes serão avisadas no app. Como é um projeto pessoal, o serviço pode ser interrompido ou encerrado; nesse
        caso, avisaremos com antecedência sempre que possível.
      </p>

      <h2>Contato</h2>
      <p>
        {config.data?.contactEmail ? <a href={`mailto:${config.data.contactEmail}`}>{config.data.contactEmail}</a> : 'O e-mail de contato será publicado aqui.'}
      </p>
    </article>
  );
}
