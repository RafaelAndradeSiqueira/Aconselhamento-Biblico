import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { api, ApiError, errorMessage } from '../api';
import { useMe } from '../session';
import type { Me } from '../types';

export function Login() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resent, setResent] = useState('');
  const back = params.get('voltar');
  const target = back?.startsWith('/') && !back.startsWith('//') ? back : '/conversas';

  const login = useMutation({
    mutationFn: () => api<Me>('/auth/login', { method: 'POST', body: { email, password } }),
    onSuccess: (user) => {
      queryClient.setQueryData(['me'], user);
      navigate(target, { replace: true });
    },
  });
  const resend = useMutation({
    mutationFn: () => api<{ message: string }>('/auth/resend-verification', { method: 'POST', body: { email } }),
    onSuccess: (data) => setResent(data.message),
  });

  if (me.data) return <Navigate to={target} replace />;
  const notVerified = login.error instanceof ApiError && login.error.code === 'EMAIL_NOT_VERIFIED';

  return (
    <div className="cartao">
      <h1>Entrar</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setResent('');
          login.mutate();
        }}
      >
        {login.isError && (
          <div className="aviso aviso--erro" role="alert">
            {errorMessage(login.error)}
            {notVerified && (
              <p style={{ margin: '0.5rem 0 0' }}>
                <button type="button" className="botao botao--texto" style={{ paddingInline: 0 }} onClick={() => resend.mutate()} disabled={resend.isPending}>
                  Reenviar o link de confirmação
                </button>
              </p>
            )}
          </div>
        )}
        {resent && (
          <div className="aviso aviso--ok" role="status">
            {resent}
          </div>
        )}
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        </div>
        <button type="submit" className="botao botao--largo" disabled={login.isPending}>
          {login.isPending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p className="cartao__rodape">
        <Link to="/esqueci-a-senha">Esqueci minha senha</Link> · <Link to="/cadastro">Criar conta</Link>
      </p>
    </div>
  );
}
