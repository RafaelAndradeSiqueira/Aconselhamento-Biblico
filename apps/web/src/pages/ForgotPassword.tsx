import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../api';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const forgot = useMutation({ mutationFn: () => api<{ message: string }>('/auth/forgot-password', { method: 'POST', body: { email } }) });

  return (
    <div className="cartao">
      <h1>Esqueci minha senha</h1>
      {forgot.isSuccess ? (
        <div className="aviso aviso--ok" role="status">
          {forgot.data.message} O link vale por 1 hora.
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            forgot.mutate();
          }}
        >
          <p style={{ color: 'var(--ardosia)', fontSize: 'var(--t-sm)' }}>Enviamos um link para você criar uma nova senha.</p>
          {forgot.isError && (
            <div className="aviso aviso--erro" role="alert">
              {errorMessage(forgot.error)}
            </div>
          )}
          <div className="campo">
            <label htmlFor="email">E-mail da conta</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <button type="submit" className="botao botao--largo" disabled={forgot.isPending}>
            Enviar link
          </button>
        </form>
      )}
      <p className="cartao__rodape">
        <Link to="/entrar">Voltar para entrar</Link>
      </p>
    </div>
  );
}
