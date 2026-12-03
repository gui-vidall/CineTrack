import { Link } from "react-router-dom";
import "../styles/components/NotFound.css";

function NotFound() {
  return (
    <main className="not-found">
      <span className="not-found__code">404</span>

      <h1>Página não encontrada</h1>

      <p>
        Parece que essa página saiu de cartaz. Mas ainda temos muitos filmes
        esperando por você.
      </p>

      <div className="not-found__actions">
        <Link to="/" className="not-found__button">
          Voltar ao início
        </Link>

        <Link to="/filmes" className="not-found__link">
          Explorar filmes
        </Link>
      </div>
    </main>
  );
}

export default NotFound;
