import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../contexts/useAuth.js";
import { getHistory, removeFromHistory } from "../services/api.js";
import "../styles/components/History.css";

function History() {
  const { token } = useAuth();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [removingMovieId, setRemovingMovieId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      try {
        setLoading(true);
        setError("");

        const response = await getHistory(token);

        if (active) {
          setHistory(response.historico || []);
        }
      } catch (err) {
        if (active) {
          console.error("Erro ao carregar histórico:", err);
          setError("Não foi possível carregar seu histórico. Tente novamente.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [token]);

  function formatDate(date) {
    if (!date) return "Data não disponível";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Data não disponível";
    }

    return parsedDate.toLocaleDateString("pt-BR");
  }

  async function handleRemove(movie) {
    try {
      setRemovingMovieId(movie.filme_id);
      setActionError("");
      setActionSuccess("");

      await removeFromHistory(movie.filme_id, token);

      setHistory((current) =>
        current.filter(
          (item) => String(item.filme_id) !== String(movie.filme_id),
        ),
      );

      setActionSuccess(`${movie.titulo} foi removido do histórico.`);
    } catch (err) {
      console.error("Erro ao remover filme do histórico:", err);
      setActionError("Não foi possível remover o filme. Tente novamente.");
    } finally {
      setRemovingMovieId(null);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="history">
        <section className="history__container">
          <header className="history__header">
            <span className="history__eyebrow">
              SUA JORNADA CINEMATOGRÁFICA
            </span>
            <h1 className="history__title">Meu histórico.</h1>
            <p className="history__description">
              Reviva os filmes que fizeram parte da sua experiência com o
              cinema.
            </p>
          </header>

          {loading && (
            <p className="history__feedback" role="status">
              Carregando seu histórico...
            </p>
          )}

          {error && (
            <p className="history__error" role="alert">
              {error}
            </p>
          )}

          {actionError && (
            <p className="history__error" role="alert">
              {actionError}
            </p>
          )}

          {actionSuccess && (
            <p className="history__success" role="status">
              {actionSuccess}
            </p>
          )}

          {!loading && !error && history.length === 0 && (
            <div className="history__empty" role="status">
              <h2>Nenhum filme registrado ainda.</h2>
              <p>
                Quando você registrar um filme como assistido, ele aparecerá
                nesta página.
              </p>
              <Link to="/filmes">Explorar catálogo</Link>
            </div>
          )}

          {!loading && !error && history.length > 0 && (
            <div
              className="history__grid"
              aria-live="polite"
              aria-busy={removingMovieId !== null}
            >
              {history.map((movie) => (
                <article className="history__card" key={movie.id}>
                  <Link to={`/filmes/${movie.filme_id}`}>
                    {movie.poster_url ? (
                      <img
                        className="history__poster"
                        src={movie.poster_url}
                        alt={`Pôster de ${movie.titulo}`}
                        width="400"
                        height="600"
                        loading="lazy"
                        decoding="async"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src =
                            "https://placehold.co/400x600/1e2024/f1ede5?text=Imagem+indisponivel";
                        }}
                      />
                    ) : (
                      <div className="history__poster-placeholder">
                        {movie.titulo}
                      </div>
                    )}
                  </Link>

                  <div className="history__info">
                    <h2>
                      <Link to={`/filmes/${movie.filme_id}`}>
                        {movie.titulo}
                      </Link>
                    </h2>

                    <p>{movie.diretor || "Diretor não informado"}</p>

                    <span className="history__date">
                      Assistido em {formatDate(movie.assistido_em)}
                    </span>

                    <button
                      type="button"
                      className="history__remove-button"
                      disabled={removingMovieId !== null}
                      onClick={() => handleRemove(movie)}
                    >
                      {removingMovieId === movie.filme_id
                        ? "Removendo..."
                        : "Remover do histórico"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default History;
