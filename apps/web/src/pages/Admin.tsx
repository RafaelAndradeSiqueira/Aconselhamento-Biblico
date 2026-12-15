import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { api, errorMessage } from '../api';
import { formatNumber, formatShortDate } from '../format';
import { useMe } from '../session';
import type { AdminOverview, AdminUsersPage, ModelOption } from '../types';

const KIND_LABELS: Record<string, string> = {
  counsel: 'Aconselhamento',
  followup: 'Acompanhamento',
  crisis: 'Crise',
  off_topic: 'Fora do tema',
  fallback: 'Resposta segura',
  erro: 'Erro',
  'em andamento': 'Em andamento',
};

const usd = (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 4 : 2 });

const shortName = (name: string) => name.replace(/^[^:]+:\s*/, '');

const isFree = (option: ModelOption) => !option.inputPerMTok && !option.outputPerMTok;

const modelLabel = (option: ModelOption) => `${shortName(option.name)}${option.isDefault ? ' (padrão)' : ''}`;

const priceLabel = (option: ModelOption) =>
  isFree(option) ? 'grátis' : `US$ ${usd(option.inputPerMTok)} por 1M tokens de entrada e US$ ${usd(option.outputPerMTok)} de saída`;

export function Admin() {
  const me = useMe();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => api<AdminOverview>('/admin/overview'), enabled: me.data?.role === 'admin' });
  const users = useQuery({
    queryKey: ['admin', 'users', query, page],
    queryFn: () => api<AdminUsersPage>(`/admin/users?query=${encodeURIComponent(query)}&page=${page}`),
    enabled: me.data?.role === 'admin',
  });
  const toggle = useMutation({
    mutationFn: (input: { id: string; disabled: boolean }) => api<void>(`/admin/users/${input.id}`, { method: 'PATCH', body: { disabled: input.disabled } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
  const setModel = useMutation({
    mutationFn: (input: { id: string; model: string | null }) => api<void>(`/admin/users/${input.id}`, { method: 'PATCH', body: { model: input.model } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });

  if (me.data?.role !== 'admin') return <Navigate to="/conversas" replace />;
  const month = overview.data?.month;
  const models = overview.data?.config.models ?? [];
  const defaultModel = models.find((option) => option.isDefault)?.id ?? overview.data?.config.model ?? '';
  const nameOf = (id: string) => shortName(models.find((option) => option.id === id)?.name ?? id);
  const totalPages = users.data ? Math.max(1, Math.ceil(users.data.total / users.data.pageSize)) : 1;

  return (
    <div style={{ maxWidth: '64rem', margin: '0 auto' }}>
      <h1>Painel admin</h1>
      <p className="conversa__data">Uso, custo e contas. Os relatos e as respostas não aparecem aqui.</p>
      {overview.isError && <div className="aviso aviso--erro">{errorMessage(overview.error)}</div>}
      {overview.data && month && (
        <>
          {month.paused && <div className="aviso aviso--erro">O teto do mês foi atingido: novos envios estão pausados até o mês que vem.</div>}
          <dl className="numeros">
            <div className="numero">
              <dt>Usuários</dt>
              <dd>
                {formatNumber(overview.data.users.total)}
                <small>
                  {overview.data.users.verified} confirmados · {overview.data.users.newLast7Days} nos últimos 7 dias
                </small>
              </dd>
            </div>
            <div className="numero">
              <dt>Conversas no mês</dt>
              <dd>
                {formatNumber(month.conversations)}
                <small>
                  {month.followups} acompanhamentos · {month.failed} falhas
                </small>
              </dd>
            </div>
            <div className="numero">
              <dt>Tokens no mês</dt>
              <dd>
                {formatNumber(month.tokens)}
                <small>
                  teto de {formatNumber(month.tokenCap)} ({Math.round((month.tokens / month.tokenCap) * 100)}%)
                </small>
              </dd>
            </div>
            <div className="numero">
              <dt>Custo estimado no mês</dt>
              <dd>
                US$ {month.costUsd.toFixed(2)}
                <small>orçamento de US$ {month.budgetUsd.toFixed(2)}</small>
              </dd>
            </div>
          </dl>
          <p className="conversa__data">
            Modelo padrão: <code>{overview.data.config.model}</code> · limite de {overview.data.config.dailyConversationLimit} conversas por pessoa por dia
          </p>

          {month.byModel.length > 0 && (
            <>
              <h2>Uso no mês, por modelo</h2>
              <div className="tabela-rolagem">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Modelo</th>
                      <th className="num">Respostas</th>
                      <th className="num">Tokens</th>
                      <th className="num">Custo estimado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {month.byModel.map((row) => (
                      <tr key={row.model}>
                        <td>{nameOf(row.model)}</td>
                        <td className="num">{row.total}</td>
                        <td className="num">{formatNumber(row.tokens)}</td>
                        <td className="num">US$ {usd(row.costUsd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <h2>Respostas no mês, por tipo</h2>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Envio</th>
                  <th>Tipo de resposta</th>
                  <th className="num">Quantidade</th>
                  <th className="num">Tempo médio</th>
                </tr>
              </thead>
              <tbody>
                {month.byKind.length === 0 && (
                  <tr>
                    <td colSpan={4}>Nenhum envio neste mês.</td>
                  </tr>
                )}
                {month.byKind.map((row) => (
                  <tr key={`${row.event}-${row.kind}`}>
                    <td>{row.event === 'conversation' ? 'Relato' : 'Acompanhamento ou nova tentativa'}</td>
                    <td>{KIND_LABELS[row.kind] ?? row.kind}</td>
                    <td className="num">{row.total}</td>
                    <td className="num">{row.avgMs ? `${Math.round(row.avgMs / 1000)} s` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2>Contas</h2>
      <p className="conversa__data">O modelo escolhido vale para as próximas respostas da pessoa, inclusive nas conversas já abertas.</p>
      {models.length > 1 && (
        <ul className="modelos">
          {models.map((option) => (
            <li key={option.id}>
              <strong>{modelLabel(option)}</strong> <code>{option.id}</code>: {priceLabel(option)}
            </li>
          ))}
        </ul>
      )}
      <form
        className="compositor__acoes"
        style={{ marginBottom: '1rem', justifyContent: 'flex-start' }}
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQuery(search);
        }}
        role="search"
      >
        <label htmlFor="busca" className="sr-only">
          Buscar por nome ou e-mail
        </label>
        <input
          id="busca"
          type="search"
          placeholder="Buscar por nome ou e-mail"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ maxWidth: '22rem' }}
        />
        <button type="submit" className="botao botao--contorno">
          Buscar
        </button>
      </form>
      {toggle.isError && <div className="aviso aviso--erro">{errorMessage(toggle.error)}</div>}
      {setModel.isError && <div className="aviso aviso--erro">{errorMessage(setModel.error)}</div>}
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Pessoa</th>
              <th>Situação</th>
              <th>Criada</th>
              <th>Último acesso</th>
              <th>Modelo</th>
              <th className="num">Conversas no mês</th>
              <th>
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.data?.users.map((user) => (
              <tr key={user.id}>
                <td>
                  {user.name}
                  <br />
                  <small>{user.email}</small>
                </td>
                <td>
                  {user.role === 'admin' && <span className="etiqueta">admin</span>}{' '}
                  {user.disabled && <span className="etiqueta etiqueta--fita">desativada</span>}{' '}
                  {!user.emailVerified && <span className="etiqueta">e-mail não confirmado</span>}
                  {user.role !== 'admin' && !user.disabled && user.emailVerified && <span className="etiqueta">ativa</span>}
                </td>
                <td>{formatShortDate(user.createdAt)}</td>
                <td>{user.lastLoginAt ? formatShortDate(user.lastLoginAt) : '—'}</td>
                <td>
                  {models.length > 1 ? (
                    <select
                      className="seletor"
                      aria-label={`Modelo de ${user.name}`}
                      value={user.model ?? defaultModel}
                      disabled={setModel.isPending}
                      onChange={(event) => setModel.mutate({ id: user.id, model: event.target.value === defaultModel ? null : event.target.value })}
                    >
                      {models.map((option) => (
                        <option key={option.id} value={option.id}>
                          {modelLabel(option)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    nameOf(user.model ?? defaultModel)
                  )}
                </td>
                <td className="num">{user.conversationsThisMonth}</td>
                <td>
                  {user.role !== 'admin' && (
                    <button
                      type="button"
                      className="botao botao--texto"
                      disabled={toggle.isPending}
                      onClick={() => toggle.mutate({ id: user.id, disabled: !user.disabled })}
                    >
                      {user.disabled ? 'Reativar' : 'Desativar'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users.data && totalPages > 1 && (
        <div className="compositor__acoes">
          <button type="button" className="botao botao--contorno" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Anterior
          </button>
          <span className="compositor__resto">
            Página {page} de {totalPages}
          </span>
          <button type="button" className="botao botao--contorno" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}
