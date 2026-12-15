import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, ApiError, errorMessage } from '../api';
import { Answer } from '../components/Answer';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Dawn } from '../components/Dawn';
import { formatDateTime } from '../format';
import type { ConversationDetail, MessageView } from '../types';

export function Conversation() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const conversation = useQuery({
    queryKey: ['conversation', id],
    queryFn: () => api<ConversationDetail>(`/conversations/${id}`),
    refetchInterval: (query) => (query.state.data?.messages.some((item) => item.status === 'processing') ? 2500 : false),
  });

  const refresh = (data: ConversationDetail) => {
    queryClient.setQueryData(['conversation', id], data);
    void queryClient.invalidateQueries({ queryKey: ['conversations'] });
  };

  const send = useMutation({
    mutationFn: () => api<ConversationDetail>(`/conversations/${id}/messages`, { method: 'POST', body: { message } }),
    onSuccess: (data) => {
      setMessage('');
      refresh(data);
    },
  });
  const retry = useMutation({ mutationFn: () => api<ConversationDetail>(`/conversations/${id}/retry`, { method: 'POST' }), onSuccess: refresh });
  const remove = useMutation({
    mutationFn: () => api<void>(`/conversations/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['conversation', id] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      navigate('/conversas', { replace: true });
    },
  });

  if (conversation.isPending) return <p className="carregando coluna">Carregando a conversa…</p>;

  if (conversation.isError) {
    const notFound = conversation.error instanceof ApiError && (conversation.error.status === 404 || conversation.error.status === 400);

    return (
      <div className="coluna">
        <div className="aviso aviso--erro">{notFound ? 'Esta conversa não existe ou foi apagada.' : errorMessage(conversation.error)}</div>
        <Link to="/conversas">Começar uma nova conversa</Link>
      </div>
    );
  }

  const data = conversation.data;
  const isFollowup = data.nextMode === 'acompanhamento';

  return (
    <div className="coluna">
      <header className="conversa__cabeca">
        <div>
          <h1>{data.title}</h1>
          <p className="conversa__data">Começou em {formatDateTime(data.createdAt)}</p>
        </div>
        <button type="button" className="botao botao--texto" onClick={() => setConfirmDelete(true)}>
          Apagar
        </button>
      </header>

      {data.messages.map((item) => (
        <MessageBlock key={item.id} message={item} attribution={data.attribution} onRetry={() => retry.mutate()} retrying={retry.isPending} />
      ))}
      {retry.isError && (
        <div className="aviso aviso--erro" role="alert">
          {errorMessage(retry.error)}
        </div>
      )}

      {data.canSend && (
        <form
          className="compositor"
          onSubmit={(event) => {
            event.preventDefault();
            send.mutate();
          }}
        >
          {send.isError && (
            <div className="aviso aviso--erro" role="alert">
              {errorMessage(send.error)}
            </div>
          )}
          <div className="campo">
            <label htmlFor="mensagem">{isFollowup ? 'Quer perguntar algo sobre esta resposta?' : 'Conte o que você está vivendo'}</label>
            <textarea
              id="mensagem"
              rows={isFollowup ? 4 : 8}
              maxLength={4000}
              value={message}
              placeholder={isFollowup ? 'Por exemplo: por onde eu começo esta semana?' : ''}
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>
          <div className="compositor__acoes">
            <p className="compositor__resto">
              {data.messagesLeft === 1 ? 'Esta é a última mensagem desta conversa.' : `Você pode enviar mais ${data.messagesLeft} mensagens nesta conversa.`}
            </p>
            <button type="submit" className="botao" disabled={send.isPending || message.trim().length < (isFollowup ? 3 : 20)}>
              {send.isPending ? 'Enviando…' : isFollowup ? 'Enviar pergunta' : 'Enviar relato'}
            </button>
          </div>
        </form>
      )}
      {data.messagesLeft === 0 && data.messages.at(-1)?.status === 'done' && (
        <div className="aviso">
          Esta conversa chegou ao limite de 3 mensagens. Se quiser falar de outra coisa, <Link to="/conversas">comece uma nova conversa</Link>.
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Apagar esta conversa?"
        confirmLabel="Apagar conversa"
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>O relato e as respostas serão apagados para sempre. Não dá para desfazer.</p>
        {remove.isError && <div className="aviso aviso--erro">{errorMessage(remove.error)}</div>}
      </ConfirmDialog>
    </div>
  );
}

function MessageBlock({ message, attribution, onRetry, retrying }: { message: MessageView; attribution: string; onRetry: () => void; retrying: boolean }) {
  if (message.role === 'user') {
    return (
      <div className="relato">
        <span className="relato__quem">{message.position === 1 ? 'Você escreveu' : 'Você perguntou'}</span>
        {message.content}
      </div>
    );
  }

  if (message.status === 'processing') return <Dawn stage={message.stage} since={message.createdAt} />;

  if (message.status === 'error' || !message.result) {
    return (
      <div className="nota" role="alert">
        <p>Não consegui preparar esta resposta. Pode ter sido uma instabilidade no serviço de inteligência artificial.</p>
        <button type="button" className="botao" onClick={onRetry} disabled={retrying}>
          {retrying ? 'Tentando…' : 'Tentar de novo'}
        </button>
      </div>
    );
  }

  return <Answer result={message.result} attribution={attribution} />;
}
