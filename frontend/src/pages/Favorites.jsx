import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../contexts/useAuth.js";
import { getFavorites, removeFavorite } from "../services/api.js";
import "../styles/components/Favorites.css";

function Favorites() {
  const { token } = useAuth();

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [removingMovieId, setRemovingMovieId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadFavorites() {
      try {
        setLoading(true);
        setError("");

        const response = await getFavorites(token);

        if (active) {
          setFavorites(response.favoritos || []);
        }
      } catch (err) {
        console.error("Erro ao carregar favoritos:", err);

        if (active) {
          setError(
            "Não foi possível carregar seus favoritos. Tente novamente.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadFavorites();

    return () => {
      active = false;
    };
  }, [token]);

  async function handleRemove(movie) {
    try {
      setRemovingMovieId(movie.filme_id);
      setActionError("");
      setActionSuccess("");

      await removeFavorite(movie.filme_id, token);

      setFavorites((current) =>
        current.filter(
          (item) => String(item.filme_id) !== String(movie.filme_id),
        ),
      );

      setActionSuccess(`${movie.titulo} foi removido dos seus favoritos.`);
    } catch (err) {
      console.error("Erro ao remover favorito:", err);
      setActionError(
        "Não foi possível remover o filme dos favoritos. Tente novamente.",
      );
    } finally {
      setRemovingMovieId(null);
    }
  }

  function formatYear(date) {
    if (!date) return null;

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return null;
    }

    return parsedDate.getUTCFullYear();
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="favorites-page">
        {actionError && (
          <p className="favorites-page__feedback--error" role="alert">
            {actionError}
          </p>
        )}

        {actionSuccess && (
          <p className="favorites-page__feedback" role="status">
            {actionSuccess}
          </p>
        )}

        <section className="favorites-page__header">
          <span>SEU ACERVO PESSOAL</span>
          <h1>Meus favoritos</h1>
          <p>Filmes que você escolheu guardar na sua coleção.</p>
        </section>

        {loading ? (
          <p role="status">Carregando seus favoritos...</p>
        ) : error ? (
          <p className="favorites-page__feedback--error" role="alert">
            {error}
          </p>
        ) : favorites.length === 0 ? (
          <div className="favorites-page__empty" role="status">
            <h2>Sua coleção está vazia</h2>
            <p>Explore o catálogo e adicione seus filmes favoritos.</p>
            <Link to="/filmes">Explorar filmes</Link>
          </div>
        ) : (
          <>
            <div
              className="favorites-page__grid"
              aria-live="polite"
              aria-busy={removingMovieId !== null}
            >
              {favorites.map((movie) => (
                <article className="favorites-page__card" key={movie.filme_id}>
                  <Link to={`/filmes/${movie.filme_id}`}>
                    <div className="favorites-page__poster">
                      <img
                        src={
                          movie.poster_url ||
                          "https://placehold.co/400x600/1e2024/f1ede5?text=Imagem+indisponivel"
                        }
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
                    </div>
                  </Link>

                  <div className="favorites-page__info">
                    <Link to={`/filmes/${movie.filme_id}`}>
                      <h2>{movie.titulo}</h2>
                    </Link>

                    <p>Direção: {movie.diretor}</p>

                    {formatYear(movie.data_lancamento) && (
                      <span>{formatYear(movie.data_lancamento)}</span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemove(movie)}
                      disabled={removingMovieId !== null}
                    >
                      {removingMovieId === movie.filme_id
                        ? "Removendo..."
                        : "♥ Remover dos favoritos"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />
    </>
  );
}

export default Favorites;
