import { usePublicConfig } from '../session';

export function Privacy() {
  const config = usePublicConfig();
  const contact = config.data?.contactEmail;

  return (
    <article className="texto-longo">
      <h1>Política de privacidade</h1>
      <p className="versao">Versão de {config.data?.termsVersion ?? '…'}</p>

      <p>
        O que você escreve aqui pode revelar sua fé, sua saúde e sua vida íntima. A Lei Geral de Proteção de Dados (LGPD) trata isso como dado pessoal sensível,
        e nós também. Esta página explica, sem rodeios, o que fazemos com seus dados.
      </p>

      <h2>O que coletamos</h2>
      <ul>
        <li>
          <strong>Conta:</strong> nome (ou apelido), e-mail e senha. A senha é guardada só como hash (bcrypt), nunca em texto.
        </li>
        <li>
          <strong>Conversas:</strong> seus relatos, perguntas e as respostas geradas. Ficam cifrados no banco de dados (AES-256).
        </li>
        <li>
          <strong>Uso:</strong> data de cada envio, tipo de resposta, quantidade de texto processado e tempo de resposta, sem o conteúdo. Serve para os limites
          e para controlar o custo do app.
        </li>
        <li>
          <strong>Cookie:</strong> um único cookie de sessão, essencial para manter você conectado. Não usamos cookies de publicidade nem de rastreamento.
        </li>
      </ul>

      <h2>Para que usamos</h2>
      <p>
        Só para gerar as respostas, guardar o seu histórico para você, enviar e-mails da conta (confirmação e recuperação de senha) e aplicar os limites de uso.
        Não vendemos, não alugamos e não usamos seus dados para publicidade.
      </p>

      <h2>Base legal</h2>
      <p>Seu consentimento específico e destacado, dado no cadastro (LGPD, art. 11, I). Você pode retirá-lo a qualquer momento excluindo sua conta.</p>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>
          <strong>Serviço de inteligência artificial:</strong> para gerar cada resposta, o texto que você envia passa pelo OpenRouter e pelo provedor do modelo
          de linguagem, que podem estar fora do Brasil. Hoje usamos um modelo gratuito, cujo provedor pode guardar o texto recebido conforme a política dele.
          Por isso, evite escrever nomes, endereços ou dados que identifiquem você ou outras pessoas.
        </li>
        <li>
          <strong>Serviço de e-mail:</strong> recebe apenas seu nome e e-mail para enviar as mensagens da conta.
        </li>
        <li>
          <strong>Hospedagem:</strong> o servidor e o banco de dados onde o app funciona.
        </li>
      </ul>

      <h2>Quem vê suas conversas</h2>
      <p>Só você. O painel de administração mostra apenas contagens de uso, nunca o conteúdo das conversas. O responsável pelo app não lê relatos.</p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto sua conta existir. Ao apagar uma conversa ou excluir a conta, o conteúdo é apagado na hora, sem cópia. Os registros de uso, sem conteúdo e sem
        ligação com você depois da exclusão, ficam para o controle de custos.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode confirmar quais dados temos, corrigi-los, pedir uma cópia, apagar conversas e excluir a conta (LGPD, art. 18). Excluir a conta e apagar
        conversas você faz direto no app. Para os outros pedidos, escreva para{' '}
        {contact ? <a href={`mailto:${contact}`}>{contact}</a> : 'o e-mail de contato que será publicado aqui'}.
      </p>

      <h2>Segurança</h2>
      <p>
        Conexão cifrada, conversas cifradas no banco, senhas com hash, sessões que podem ser encerradas a qualquer momento e limites contra abuso. Nenhum
        sistema é perfeitamente seguro; se acontecer um incidente que afete você, avisaremos.
      </p>
    </article>
  );
}
