import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, errorMessage } from '../api';

export function ResetPassword() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const reset = useMutation({
    mutationFn: () => api<{ message: string }>('/auth/reset-password', { method: 'POST', body: { token: params.get('token') ?? '', password } }),
  });

  return (
    <div className="cartao">
      <h1>Nova senha</h1>
      {reset.isSuccess ? (
        <>
          <div className="aviso aviso--ok" role="status">
            {reset.data.message}
          </div>
          <Link to="/entrar" className="botao botao--largo">
            Entrar
          </Link>
        </>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            reset.mutate();
          }}
        >
          {reset.isError && (
            <div className="aviso aviso--erro" role="alert">
              {errorMessage(reset.error)}
            </div>
          )}
          <div className="campo">
            <label htmlFor="senha">Nova senha</label>
            <input
              id="senha"
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <span className="dica">Pelo menos 10 caracteres. Por segurança, as outras sessões abertas serão encerradas.</span>
          </div>
          <button type="submit" className="botao botao--largo" disabled={reset.isPending}>
            Salvar nova senha
          </button>
        </form>
      )}
    </div>
  );
}
