import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api, errorMessage } from '../api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatDateTime } from '../format';
import { useMe } from '../session';
import type { Me } from '../types';

export function Account() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState(me.data?.name ?? '');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [deletePassword, setDeletePassword] = useState('');
  const [confirming, setConfirming] = useState(false);

  const saveName = useMutation({
    mutationFn: () => api<Me>('/me', { method: 'PATCH', body: { name } }),
    onSuccess: (user) => queryClient.setQueryData(['me'], user),
  });
  const changePassword = useMutation({
    mutationFn: () => api<{ message: string }>('/me/password', { method: 'POST', body: passwords }),
    onSuccess: () => setPasswords({ currentPassword: '', newPassword: '' }),
  });
  const deleteAccount = useMutation({
    mutationFn: () => api<{ message: string }>('/me', { method: 'DELETE', body: { password: deletePassword } }),
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(['me'], null);
      navigate('/', { replace: true });
    },
  });

  if (!me.data) return null;

  return (
    <div className="coluna">
      <h1>Minha conta</h1>
      <p className="conversa__data">
        {me.data.email} · conta criada em {formatDateTime(me.data.createdAt)}
      </p>

      <section className="secao" aria-labelledby="nome-titulo">
        <h2 id="nome-titulo">Nome</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            saveName.mutate();
          }}
        >
          {saveName.isSuccess && <div className="aviso aviso--ok">Nome salvo.</div>}
          {saveName.isError && <div className="aviso aviso--erro">{errorMessage(saveName.error)}</div>}
          <div className="campo">
            <label htmlFor="nome">Como podemos chamar você?</label>
            <input id="nome" type="text" required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <p>
            <button type="submit" className="botao botao--contorno" disabled={saveName.isPending}>
              Salvar nome
            </button>
          </p>
        </form>
      </section>

      <section className="secao" aria-labelledby="senha-titulo">
        <h2 id="senha-titulo">Trocar senha</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            changePassword.mutate();
          }}
        >
          {changePassword.isSuccess && <div className="aviso aviso--ok">{changePassword.data.message}</div>}
          {changePassword.isError && <div className="aviso aviso--erro">{errorMessage(changePassword.error)}</div>}
          <div className="campo">
            <label htmlFor="atual">Senha atual</label>
            <input
              id="atual"
              type="password"
              autoComplete="current-password"
              required
              value={passwords.currentPassword}
              onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })}
            />
          </div>
          <div className="campo">
            <label htmlFor="nova">Nova senha</label>
            <input
              id="nova"
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              value={passwords.newPassword}
              onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })}
            />
            <span className="dica">Pelo menos 10 caracteres.</span>
          </div>
          <p>
            <button type="submit" className="botao botao--contorno" disabled={changePassword.isPending}>
              Trocar senha
            </button>
          </p>
        </form>
      </section>

      <section className="secao secao--perigo" aria-labelledby="excluir-titulo">
        <h2 id="excluir-titulo">Excluir conta</h2>
        <p>Apaga sua conta e todas as suas conversas na hora. Não guardamos cópia dos seus relatos, e não dá para desfazer.</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setConfirming(true);
          }}
        >
          <div className="campo">
            <label htmlFor="senha-excluir">Confirme com sua senha</label>
            <input
              id="senha-excluir"
              type="password"
              autoComplete="current-password"
              required
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
            />
          </div>
          <p>
            <button type="submit" className="botao botao--perigo">
              Excluir minha conta
            </button>
          </p>
        </form>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Excluir sua conta?"
        confirmLabel="Excluir para sempre"
        busy={deleteAccount.isPending}
        onConfirm={() => deleteAccount.mutate()}
        onCancel={() => {
          setConfirming(false);
          deleteAccount.reset();
        }}
      >
        <p>Sua conta e todas as conversas serão apagadas agora. Não dá para desfazer.</p>
        {deleteAccount.isError && <div className="aviso aviso--erro">{errorMessage(deleteAccount.error)}</div>}
      </ConfirmDialog>
    </div>
  );
}
