import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { api } from '../api';
import { formatShortDate } from '../format';
import { useMe, useSignOut } from '../session';
import type { ConversationList } from '../types';
import { Brand } from './Brand';

export function useConversationList(enabled = true) {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => api<ConversationList>('/conversations'),
    enabled,
    refetchInterval: (query) => (query.state.data?.conversations.some((conversation) => conversation.status === 'processing') ? 4000 : false),
  });
}

export function AppLayout() {
  const me = useMe();
  const list = useConversationList(Boolean(me.data));
  const signOut = useSignOut();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (me.isPending) return <p className="carregando coluna">Carregando…</p>;
  if (!me.data) return <Navigate to={`/entrar?voltar=${encodeURIComponent(location.pathname)}`} replace />;

  const conversations = list.data?.conversations ?? [];

  return (
    <div className="app">
      <a href="#conteudo" className="pular">
        Pular para o conteúdo
      </a>
      <div className="barra-movel">
        <Brand to="/conversas" />
        <button type="button" className="botao botao--contorno" aria-expanded={open} aria-controls="lateral" onClick={() => setOpen(true)}>
          Conversas
        </button>
      </div>
      <aside id="lateral" className="lateral" data-aberta={open} aria-label="Suas conversas">
        <div className="compositor__acoes">
          <Brand to="/conversas" />
          {open && (
            <button type="button" className="botao botao--texto" onClick={() => setOpen(false)}>
              Fechar
            </button>
          )}
        </div>
        <Link to="/conversas" className="botao botao--largo">
          Nova conversa
        </Link>
        <nav className="lateral__lista" aria-label="Histórico">
          <p className="lateral__titulo">Histórico</p>
          {list.isPending && <p className="vazio">Carregando…</p>}
          {!list.isPending && !conversations.length && <p className="vazio">Suas conversas vão aparecer aqui. Só você tem acesso a elas.</p>}
          {conversations.map((conversation) => (
            <NavLink key={conversation.id} to={`/conversas/${conversation.id}`} className="conversa-link">
              {conversation.status === 'processing' && <span className="preparando" aria-label="Resposta sendo preparada" />}
              {conversation.title}
              <small>
                {formatShortDate(conversation.updatedAt)} · {conversation.messageCount} de {list.data?.limits.maxMessagesPerConversation ?? 3} mensagens
              </small>
            </NavLink>
          ))}
        </nav>
        <div className="lateral__fim">
          <p className="lateral__pessoa">
            {me.data.name} · {me.data.email}
          </p>
          <NavLink to="/conta" className="botao botao--texto">
            Minha conta
          </NavLink>
          {me.data.role === 'admin' && (
            <NavLink to="/admin" className="botao botao--texto">
              Painel admin
            </NavLink>
          )}
          <button
            type="button"
            className="botao botao--texto"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
          >
            Sair
          </button>
        </div>
      </aside>
      <main id="conteudo" className="principal">
        <Outlet />
      </main>
    </div>
  );
}
