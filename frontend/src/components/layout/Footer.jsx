import { Link } from "react-router-dom";
import "../../styles/components/Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer__content">
        <div className="footer__brand">
          <Link to="/" className="footer__logo">
            CineTrack
          </Link>

          <p>
            Descubra filmes, registre suas experiências e construa sua própria
            história cinematográfica.
          </p>
        </div>

        <nav className="footer__nav" aria-label="Navegação do rodapé">
          <Link to="/">Início</Link>
          <Link to="/filmes">Filmes</Link>
          <Link to="/listas">Minhas listas</Link>
        </nav>
      </div>

      <div className="footer__bottom">
        <p>
          © {new Date().getFullYear()} CineTrack. Todos os direitos reservados.
        </p>

        <span>Feito para quem ama cinema.</span>
      </div>
    </footer>
  );
}

export default Footer;
