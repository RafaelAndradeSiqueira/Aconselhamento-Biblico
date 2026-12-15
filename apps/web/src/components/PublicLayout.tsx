import { Link, Outlet } from 'react-router';
import { useMe } from '../session';
import { Brand } from './Brand';
import { Footer } from './Footer';

export function PublicLayout() {
  const me = useMe();

  return (
    <>
      <a href="#conteudo" className="pular">
        Pular para o conteúdo
      </a>
      <header className="topo">
        <Brand />
        <nav aria-label="Conta">
          {me.data ? (
            <Link to="/conversas" className="botao">
              Minhas conversas
            </Link>
          ) : (
            <>
              <Link to="/entrar" className="botao botao--texto">
                Entrar
              </Link>
              <Link to="/cadastro" className="botao botao--contorno">
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </header>
      <main id="conteudo" className="pagina">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
