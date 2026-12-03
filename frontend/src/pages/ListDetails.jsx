import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../contexts/useAuth.js";
import {
  getLists,
  getListMovies,
  getMovies,
  addMovieToList,
  removeMovieFromList,
} from "../services/api.js";
import "../styles/components/ListDetails.css";

function ListDetails() {
  const { id } = useParams();
  const { token } = useAuth();

  const [list, setList] = useState(null);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [availableMovies, setAvailableMovies] = useState([]);
  const [showCatalog, setShowCatalog] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [addingMovieId, setAddingMovieId] = useState(null);

  const [removingMovieId, setRemovingMovieId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadListDetails() {
      try {
        setLoading(true);
        setError("");

        const [listsResponse, moviesResponse] = await Promise.all([
          getLists(token),
          getListMovies(id, token),
        ]);

        const currentList = listsResponse.listas.find(
          (item) => String(item.id) === String(id),
        );

        if (!active) {
          return;
        }

        if (!currentList) {
          setError("Lista não encontrada.");
          return;
        }

        setList(currentList);
        setMovies(moviesResponse.filmes);
      } catch (err) {
        if (active) {
          console.error("Erro ao carregar detalhes da lista:", err);
          setError("Não foi possível carregar esta lista. Tente novamente.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadListDetails();

    return () => {
      active = false;
    };
  }, [id, token]);

  async function handleShowCatalog() {
    setShowCatalog((current) => !current);
    setActionError("");
    setActionSuccess("");

    if (availableMovies.length > 0) {
      return;
    }

    try {
      setLoadingCatalog(true);

      const response = await getMovies();

      setAvailableMovies(response);
    } catch (err) {
      console.error("Erro ao carregar catálogo:", err);
      setActionError("Não foi possível carregar o catálogo de filmes.");
    } finally {
      setLoadingCatalog(false);
    }
  }

  async function handleAddMovie(movie) {
    try {
      setAddingMovieId(movie.id);
      setActionError("");
      setActionSuccess("");

      await addMovieToList(id, movie.id, token);

      setActionSuccess(`${movie.titulo} foi adicionado à lista.`);

      try {
        const response = await getListMovies(id, token);
        setMovies(response.filmes);
      } catch {
        setActionError(
          "O filme foi adicionado, mas não foi possível atualizar a lista. Recarregue a página.",
        );
      }
    } catch (err) {
      console.error("Erro ao adicionar filme à lista:", err);
      setActionError("Não foi possível adicionar o filme. Tente novamente.");
    } finally {
      setAddingMovieId(null);
    }
  }

  async function handleRemoveMovie(movie) {
    try {
      setRemovingMovieId(movie.id);
      setActionError("");
      setActionSuccess("");

      await removeMovieFromList(id, movie.id, token);

      setActionSuccess(`${movie.titulo} foi removido da lista.`);

      try {
        const response = await getListMovies(id, token);
        setMovies(response.filmes);
      } catch {
        setActionError(
          "O filme foi removido, mas não foi possível atualizar a lista. Recarregue a página.",
        );
      }
    } catch (err) {
      console.error("Erro ao remover filme da lista:", err);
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

      <main id="main-content" tabIndex={-1} className="list-details">
        <section className="list-details__container">
          <Link to="/listas" className="list-details__back">
            ← Voltar para minhas listas
          </Link>

          {loading && (
            <p className="list-details__feedback" role="status">
              Carregando lista...
            </p>
          )}

          {error && (
            <p className="list-details__error" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && list && (
            <>
              <header className="list-details__header">
                <span className="list-details__eyebrow">
                  SUA COLEÇÃO PESSOAL
                </span>

                <h1>{list.nome}.</h1>

                <p>{list.descricao || "Sem descrição."}</p>

                <div className="list-details__actions">
                  <span className="list-details__count">
                    {movies.length} {movies.length === 1 ? "filme" : "filmes"}
                  </span>

                  <button
                    type="button"
                    className="list-details__add-button"
                    onClick={handleShowCatalog}
                    aria-expanded={showCatalog}
                    aria-controls="list-details-catalog"
                  >
                    {showCatalog ? "Fechar catálogo" : "+ Adicionar filmes"}
                  </button>
                </div>
              </header>

              {showCatalog && (
                <section
                  className="list-details__catalog"
                  id="list-details-catalog"
                >
                  <div className="list-details__catalog-header">
                    <h2>Adicionar filmes</h2>
                    <p>Escolha os filmes que deseja incluir nesta coleção.</p>
                  </div>

                  {loadingCatalog && (
                    <p className="list-details__feedback" role="status">
                      Carregando catálogo...
                    </p>
                  )}

                  {!loadingCatalog && availableMovies.length === 0 && (
                    <p className="list-details__feedback" role="status">
                      Nenhum filme disponível no catálogo.
                    </p>
                  )}

                  {!loadingCatalog && availableMovies.length > 0 && (
                    <div
                      className="list-details__catalog-grid"
                      aria-live="polite"
                      aria-busy={loadingCatalog}
                    >
                      {availableMovies.map((movie) => {
                        const alreadyAdded = movies.some(
                          (item) => String(item.id) === String(movie.id),
                        );

                        return (
                          <article
                            className="list-details__catalog-card"
                            key={movie.id}
                          >
                            {movie.poster_url ? (
                              <img
                                src={movie.poster_url}
                                alt={`Pôster de ${movie.titulo}`}
                                width="400"
                                height="600"
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <div className="list-details__poster-placeholder">
                                {movie.titulo}
                              </div>
                            )}

                            <h3>{movie.titulo}</h3>

                            <button
                              type="button"
                              disabled={alreadyAdded || addingMovieId !== null}
                              onClick={() => handleAddMovie(movie)}
                            >
                              {alreadyAdded
                                ? "Já adicionado"
                                : addingMovieId === movie.id
                                  ? "Adicionando..."
                                  : "Adicionar à lista"}
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {actionError && (
                <p className="list-details__error" role="alert">
                  {actionError}
                </p>
              )}

              {actionSuccess && (
                <p className="list-details__success" role="status">
                  {actionSuccess}
                </p>
              )}

              {movies.length === 0 ? (
                <div className="list-details__empty" role="status">
                  <h2>Sua lista ainda está vazia.</h2>
                  <p>Adicione filmes para começar a construir sua coleção.</p>
                </div>
              ) : (
                <div className="list-details__grid" aria-live="polite">
                  {movies.map((movie) => (
                    <article className="list-details__movie" key={movie.id}>
                      <Link to={`/filmes/${movie.id}`}>
                        {movie.poster_url ? (
                          <img
                            src={movie.poster_url}
                            alt={`Pôster de ${movie.titulo}`}
                            width="400"
                            height="600"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="list-details__poster-placeholder">
                            <span>{movie.titulo}</span>
                          </div>
                        )}
                      </Link>

                      <h2>{movie.titulo}</h2>

                      <span>
                        {movie.data_lancamento
                          ? new Date(movie.data_lancamento).getUTCFullYear()
                          : "Ano não informado"}
                      </span>

                      <button
                        type="button"
                        className="list-details__remove-button"
                        disabled={removingMovieId !== null}
                        onClick={() => handleRemoveMovie(movie)}
                      >
                        {removingMovieId === movie.id
                          ? "Removendo..."
                          : "Remover da lista"}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default ListDetails;
