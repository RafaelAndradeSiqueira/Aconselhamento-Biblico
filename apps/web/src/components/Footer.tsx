import { Link } from 'react-router';

export function Footer() {
  return (
    <footer className="rodape">
      <div className="rodape__dentro">
        <p className="socorro">
          Corre perigo agora? Ligue <a href="tel:188">188</a> (CVV, 24 horas, gratuito) ou <a href="tel:192">192</a> (SAMU).
        </p>
        <p>Projeto pessoal, gratuito e sem fins comerciais. Sem vínculo com a Convenção Batista Brasileira. Não substitui pastor, psicólogo nem médico.</p>
        <div className="rodape__links">
          <Link to="/termos">Termos de uso</Link>
          <Link to="/privacidade">Política de privacidade</Link>
          <span>Textos bíblicos: Bíblia Livre (2018), CC BY 3.0 BR.</span>
        </div>
      </div>
    </footer>
  );
}
