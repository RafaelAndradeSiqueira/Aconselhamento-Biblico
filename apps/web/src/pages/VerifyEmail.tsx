import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, errorMessage } from '../api';

export function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const verify = useMutation({ mutationFn: () => api<{ message: string }>('/auth/verify-email', { method: 'POST', body: { token } }) });
  const started = useRef(false);

  useEffect(() => {
    if (!started.current && token) {
      started.current = true;
      verify.mutate();
    }
  }, [token, verify]);

  return (
    <div className="cartao">
      <h1>Confirmação de e-mail</h1>
      {!token && <div className="aviso aviso--erro">Link incompleto. Abra o link exatamente como chegou no e-mail.</div>}
      {verify.isPending && <p>Confirmando…</p>}
      {verify.isSuccess && (
        <>
          <div className="aviso aviso--ok" role="status">
            {verify.data.message}
          </div>
          <Link to="/entrar" className="botao botao--largo">
            Entrar
          </Link>
        </>
      )}
      {verify.isError && (
        <>
          <div className="aviso aviso--erro" role="alert">
            {errorMessage(verify.error)}
          </div>
          <p className="cartao__rodape">
            Na tela de <Link to="/entrar">entrar</Link> você pode pedir um novo link.
          </p>
        </>
      )}
    </div>
  );
}
