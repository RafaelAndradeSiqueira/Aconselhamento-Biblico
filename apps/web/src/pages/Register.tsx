import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../api';

const MIN_PASSWORD = 10;

export function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', acceptTerms: false });
  const register = useMutation({
    mutationFn: () => api<{ message: string }>('/auth/register', { method: 'POST', body: form }),
  });

  if (register.isSuccess) {
    return (
      <div className="cartao">
        <h1>Confira seu e-mail</h1>
        <p>{register.data.message}</p>
        <p className="cartao__rodape">
          O link vale por 24 horas. Depois de confirmar, <Link to="/entrar">entre aqui</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="cartao">
      <h1>Criar conta</h1>
      <p style={{ color: 'var(--ardosia)', fontSize: 'var(--t-sm)' }}>Gratuita. Suas conversas ficam guardadas para você voltar a elas quando quiser.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          register.mutate();
        }}
      >
        {register.isError && (
          <div className="aviso aviso--erro" role="alert">
            {errorMessage(register.error)}
          </div>
        )}
        <div className="campo">
          <label htmlFor="nome">Como podemos chamar você?</label>
          <input
            id="nome"
            type="text"
            autoComplete="given-name"
            required
            minLength={2}
            maxLength={100}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <span className="dica">Pode ser só o primeiro nome ou um apelido.</span>
        </div>
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </div>
        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            value={form.password}
            aria-describedby="senha-dica"
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <span id="senha-dica" className="dica">
            Pelo menos {MIN_PASSWORD} caracteres. Uma frase curta é fácil de lembrar e difícil de adivinhar.
          </span>
        </div>
        <label className="marcar campo">
          <input type="checkbox" required checked={form.acceptTerms} onChange={(event) => setForm({ ...form, acceptTerms: event.target.checked })} />
          <span>
            Tenho 18 anos ou mais, li e aceito os{' '}
            <Link to="/termos" target="_blank">
              termos de uso
            </Link>{' '}
            e a{' '}
            <Link to="/privacidade" target="_blank">
              política de privacidade
            </Link>
            , e concordo que meus relatos sejam processados para gerar as respostas.
          </span>
        </label>
        <button type="submit" className="botao botao--largo" disabled={register.isPending}>
          {register.isPending ? 'Criando…' : 'Criar conta'}
        </button>
      </form>
      <p className="cartao__rodape">
        Já tem conta? <Link to="/entrar">Entrar</Link>
      </p>
    </div>
  );
}
