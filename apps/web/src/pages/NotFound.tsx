import { Link } from 'react-router';

export function NotFound() {
  return (
    <div className="cartao">
      <h1>Página não encontrada</h1>
      <p>O endereço pode estar incompleto ou a página foi removida.</p>
      <Link to="/" className="botao botao--largo">
        Ir para o início
      </Link>
    </div>
  );
}
