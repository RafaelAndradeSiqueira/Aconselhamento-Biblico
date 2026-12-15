import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api, errorMessage } from '../api';
import { useConversationList } from '../components/AppLayout';
import { useMe } from '../session';
import type { ConversationDetail } from '../types';

const MIN = 20;
const MAX = 4000;

export function NewConversation() {
  const me = useMe();
  const list = useConversationList();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const start = useMutation({
    mutationFn: () => api<ConversationDetail>('/conversations', { method: 'POST', body: { message } }),
    onSuccess: (conversation) => {
      queryClient.setQueryData(['conversation', conversation.id], conversation);
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      navigate(`/conversas/${conversation.id}`);
    },
  });
  const limits = list.data?.limits;
  const left = limits ? Math.max(0, limits.dailyLimit - limits.usedToday) : null;
  const blocked = left === 0 || limits?.paused;
  const firstName = me.data?.name.split(' ')[0];

  return (
    <div className="coluna">
      <div className="nova__cabeca">
        <h1>O que você está vivendo{firstName ? `, ${firstName}` : ''}?</h1>
        <p>
          Escreva do seu jeito, como contaria a alguém de confiança. Quanto mais você contar sobre a situação e sobre como se sente, mais a resposta vai falar
          com você.
        </p>
      </div>
      {limits?.paused && (
        <div className="aviso aviso--erro">O app atingiu o limite de uso deste mês e está pausado para novos envios. Suas conversas continuam disponíveis.</div>
      )}
      {left === 0 && !limits?.paused && (
        <div className="aviso">
          Você já começou {limits?.dailyLimit} conversas hoje, o limite diário. Amanhã você pode começar outras; até lá, pode continuar as conversas abertas.
        </div>
      )}
      <form
        className="compositor"
        onSubmit={(event) => {
          event.preventDefault();
          start.mutate();
        }}
      >
        {start.isError && (
          <div className="aviso aviso--erro" role="alert">
            {errorMessage(start.error)}
          </div>
        )}
        <div className="campo">
          <label htmlFor="relato" className="sr-only">
            Seu relato
          </label>
          <textarea
            id="relato"
            rows={9}
            maxLength={MAX}
            value={message}
            disabled={blocked}
            placeholder="Por exemplo: perdi o emprego há dois meses e não consigo dormir pensando nas contas. Tenho vergonha de contar para minha família…"
            onChange={(event) => setMessage(event.target.value)}
          />
          <span className="contador" aria-live="polite">
            {message.trim().length < MIN ? `Mínimo de ${MIN} caracteres` : `${message.length} de ${MAX}`}
          </span>
        </div>
        <div className="compositor__acoes">
          <p className="compositor__resto">
            {left !== null && !blocked ? `Você pode começar mais ${left} ${left === 1 ? 'conversa' : 'conversas'} hoje.` : ''}
          </p>
          <button type="submit" className="botao" disabled={blocked || start.isPending || message.trim().length < MIN}>
            {start.isPending ? 'Enviando…' : 'Enviar relato'}
          </button>
        </div>
      </form>
      <p className="lembrete">
        Não precisa escrever nomes, endereços ou dados que identifiquem alguém. Se você corre perigo agora, ligue <a href="tel:188">188</a> (CVV) ou{' '}
        <a href="tel:192">192</a> (SAMU).
      </p>
    </div>
  );
}
