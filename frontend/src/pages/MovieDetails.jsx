import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../contexts/useAuth.js";
import {
  getMovieById,
  getMovieReviews,
  getMyRatings,
  submitMovieRating,
  getHistory,
  addToHistory,
  removeFromHistory,
  getFavorites,
  addFavorite,
  removeFavorite,
} from "../services/api.js";
import "../styles/components/MovieDetails.css";

function MovieDetails() {
  const { id } = useParams();
  const { token, isAuthenticated } = useAuth();

  const [movie, setMovie] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [myRating, setMyRating] = useState(null);

  const [isWatched, setIsWatched] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historySubmitting, setHistorySubmitting] = useState(false);
  const [historyFeedback, setHistoryFeedback] = useState("");
  const [historyFeedbackType, setHistoryFeedbackType] = useState("status");

  const [isFavorite, setIsFavorite] = useState(false);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [favoritesSubmitting, setFavoritesSubmitting] = useState(false);
  const [favoritesFeedback, setFavoritesFeedback] = useState("");
  const [favoritesFeedbackType, setFavoritesFeedbackType] = useState("status");

  const [rating, setRating] = useState("");
  const [comentario, setComentario] = useState("");

  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [reviewsError, setReviewsError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("status");

  useEffect(() => {
    let cancelled = false;

    async function fetchMovieDetails() {
      try {
        setLoading(true);
        setError("");

        const data = await getMovieById(id);

        if (cancelled) return;

        setMovie({
          id: data.id,
          title: data.titulo,
          originalTitle: data.titulo_original,
          year: new Date(data.data_lancamento).getUTCFullYear(),
          duration: data.duracao,
          genre: data.generos.join(", "),
          rating: Number(data.media_avaliacoes),
          totalRatings: Number(data.total_avaliacoes),
          poster: data.poster_url,
          director: data.diretor,
          synopsis: data.sinopse,
        });
      } catch (err) {
        if (cancelled) return;

        console.error("Erro ao carregar detalhes do filme:", err);
        setError("Não foi possível carregar os detalhes deste filme.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchMovieDetails();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    async function fetchReviews() {
      try {
        setReviewsLoading(true);
        setReviewsError("");

        const response = await getMovieReviews(id);

        if (cancelled) return;

        setReviews(response.avaliacoes || []);
      } catch (err) {
        if (cancelled) return;

        setReviewsError(
          err.message || "Não foi possível carregar as avaliações.",
        );
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    }

    fetchReviews();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    async function fetchMyRating() {
      setMyRating(null);
      setRating("");
      setComentario("");

      if (!isAuthenticated || !token) {
        return;
      }

      try {
        const response = await getMyRatings(token);

        if (cancelled) return;

        const existingRating = response.avaliacoes.find(
          (item) => String(item.filme_id) === String(id),
        );

        if (existingRating) {
          setMyRating(existingRating);
          setRating(String(existingRating.nota));
          setComentario(existingRating.comentario || "");
        }
      } catch (err) {
        if (cancelled) return;

        console.error("Erro ao consultar sua avaliação:", err);
      }
    }

    fetchMyRating();

    return () => {
      cancelled = true;
    };
  }, [id, token, isAuthenticated]);

  useEffect(() => {
    let cancelled = false;

    async function fetchHistory() {
      setIsWatched(false);
      setHistoryFeedbackType("alert");
      setHistoryFeedback("");
      setHistoryLoading(false);

      if (!isAuthenticated || !token) {
        return;
      }

      try {
        setHistoryLoading(true);

        const response = await getHistory(token);

        if (cancelled) return;

        const movieInHistory = response.historico.some(
          (item) => String(item.filme_id) === String(id),
        );

        setIsWatched(movieInHistory);
      } catch (err) {
        if (cancelled) return;

        setHistoryFeedback(
          err.message || "Não foi possível consultar seu histórico.",
        );
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    }

    fetchHistory();

    return () => {
      cancelled = true;
    };
  }, [id, token, isAuthenticated]);

  useEffect(() => {
    let cancelled = false;

    async function fetchFavorites() {
      setIsFavorite(false);
      setFavoritesFeedbackType("alert");
      setFavoritesFeedback("");
      setFavoritesLoading(false);

      if (!isAuthenticated || !token) {
        return;
      }

      try {
        setFavoritesLoading(true);

        const response = await getFavorites(token);

        if (cancelled) return;

        const movieInFavorites = response.favoritos.some(
          (item) => String(item.filme_id) === String(id),
        );

        setIsFavorite(movieInFavorites);
      } catch (err) {
        if (cancelled) return;

        setFavoritesFeedback(
          err.message || "Não foi possível consultar seus favoritos.",
        );
      } finally {
        if (!cancelled) {
          setFavoritesLoading(false);
        }
      }
    }

    fetchFavorites();

    return () => {
      cancelled = true;
    };
  }, [id, token, isAuthenticated]);

  async function handleMarkAsWatched() {
    try {
      setHistorySubmitting(true);
      setHistoryFeedback("");
      setHistoryFeedbackType("status");

      await addToHistory(id, token);

      setIsWatched(true);
      setHistoryFeedback("Filme registrado no seu histórico com sucesso.");
    } catch (err) {
      setHistoryFeedbackType("alert");
      setHistoryFeedback(err.message || "Não foi possível registrar o filme.");
    } finally {
      setHistorySubmitting(false);
    }
  }

  async function handleRemoveFromHistory() {
    try {
      setHistorySubmitting(true);
      setHistoryFeedback("");
      setHistoryFeedbackType("status");

      await removeFromHistory(id, token);

      setIsWatched(false);
      setHistoryFeedback("Registro removido do seu histórico com sucesso.");
    } catch (err) {
      setHistoryFeedbackType("alert");
      setHistoryFeedback(
        err.message || "Não foi possível remover o registro do histórico.",
      );
    } finally {
      setHistorySubmitting(false);
    }
  }

  async function handleToggleFavorite() {
    try {
      setFavoritesSubmitting(true);
      setFavoritesFeedback("");
      setFavoritesFeedbackType("status");

      if (isFavorite) {
        await removeFavorite(id, token);
        setIsFavorite(false);
        setFavoritesFeedback("Filme removido dos seus favoritos.");
      } else {
        await addFavorite(id, token);
        setIsFavorite(true);
        setFavoritesFeedback("Filme adicionado aos seus favoritos.");
      }
    } catch (err) {
      setFavoritesFeedbackType("alert");
      setFavoritesFeedback(
        err.message || "Não foi possível atualizar seus favoritos.",
      );
    } finally {
      setFavoritesSubmitting(false);
    }
  }

  async function handleSubmitRating(event) {
    event.preventDefault();

    if (!rating) {
      setFeedbackType("alert");
      setFeedback("Selecione uma nota antes de enviar.");
      return;
    }

    try {
      setSubmitting(true);
      setFeedback("");
      setFeedbackType("status");

      await submitMovieRating(
        {
          filme_id: Number(id),
          nota: Number(rating),
          comentario,
        },
        token,
      );
    } catch (err) {
      setFeedbackType("alert");
      setFeedback(err.message || "Não foi possível salvar sua avaliação.");
      setSubmitting(false);
      return;
    }

    setRating("");
    setComentario("");
    setFeedback("Sua avaliação foi salva com sucesso.");

    try {
      // Atualizar avaliações públicas
      const reviewsResponse = await getMovieReviews(id);
      setReviews(reviewsResponse.avaliacoes || []);
      setReviewsError("");

      // Atualizar dados do filme e sua média
      const movieResponse = await getMovieById(id);

      setMovie((current) => ({
        ...current,
        rating: Number(movieResponse.media_avaliacoes),
        totalRatings: Number(movieResponse.total_avaliacoes),
      }));

      // Atualizar avaliação pessoal
      const myRatingsResponse = await getMyRatings(token);

      const updatedRating = myRatingsResponse.avaliacoes.find(
        (item) => String(item.filme_id) === String(id),
      );

      setMyRating(updatedRating || null);
    } catch {
      setFeedback(
        "Sua avaliação foi salva, mas não foi possível atualizar todos os dados da página. Recarregue-a.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function formatDate(date) {
    if (!date) return "Data não disponível";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Data não disponível";
    }

    return new Intl.DateTimeFormat("pt-BR").format(parsedDate);
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="movie-details">
        <Link to="/filmes" className="movie-details__back">
          ← Voltar ao catálogo
        </Link>

        {loading ? (
          <p role="status">Carregando detalhes do filme...</p>
        ) : error ? (
          <>
            <h1>Não foi possível carregar o filme</h1>
            <p role="alert">{error}</p>
          </>
        ) : movie ? (
          <>
            <section className="movie-details__content">
              <div className="movie-details__poster">
                <img
                  src={
                    movie.poster ||
                    "https://placehold.co/400x600/1e2024/f1ede5?text=Imagem+indisponivel"
                  }
                  alt={`Pôster de ${movie.title}`}
                  width="400"
                  height="600"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src =
                      "https://placehold.co/400x600/1e2024/f1ede5?text=Imagem+indisponivel";
                  }}
                />
              </div>

              <div className="movie-details__info">
                <span className="movie-details__genre">
                  {movie.year}
                  {movie.duration ? ` · ${movie.duration} min` : ""}
                  {movie.genre ? ` · ${movie.genre}` : ""}
                </span>

                <h1 className="movie-details__title">{movie.title}</h1>

                {movie.originalTitle && movie.originalTitle !== movie.title && (
                  <p className="movie-details__original-title">
                    {movie.originalTitle}
                  </p>
                )}

                <p className="movie-details__director">
                  Direção: {movie.director}
                </p>

                <div className="movie-details__history">
                  {isAuthenticated ? (
                    <>
                      <button
                        type="button"
                        onClick={
                          isWatched
                            ? handleRemoveFromHistory
                            : handleMarkAsWatched
                        }
                        disabled={historyLoading || historySubmitting}
                        aria-busy={historyLoading || historySubmitting}
                      >
                        {historyLoading
                          ? "Verificando histórico..."
                          : historySubmitting
                            ? "Atualizando..."
                            : isWatched
                              ? "Desfazer registro"
                              : "Marcar como assistido"}
                      </button>

                      {historyFeedback && (
                        <p role={historyFeedbackType}>{historyFeedback}</p>
                      )}
                    </>
                  ) : (
                    <p>
                      <Link to="/entrar">Entre na sua conta</Link> para
                      registrar este filme como assistido.
                    </p>
                  )}
                </div>

                <div className="movie-details__favorites">
                  {isAuthenticated ? (
                    <>
                      <button
                        type="button"
                        onClick={handleToggleFavorite}
                        disabled={favoritesLoading || favoritesSubmitting}
                        aria-busy={favoritesLoading || favoritesSubmitting}
                      >
                        {favoritesLoading
                          ? "Verificando favoritos..."
                          : favoritesSubmitting
                            ? "Atualizando..."
                            : isFavorite
                              ? "♥ Remover dos favoritos"
                              : "♡ Adicionar aos favoritos"}
                      </button>

                      {favoritesFeedback && (
                        <p role={favoritesFeedbackType}>{favoritesFeedback}</p>
                      )}
                    </>
                  ) : (
                    <p>
                      <Link to="/entrar">Entre na sua conta</Link> para
                      favoritar este filme.
                    </p>
                  )}
                </div>

                <div className="movie-details__rating">
                  {movie.totalRatings > 0
                    ? `★ ${Number(movie.rating).toFixed(1)}`
                    : "Ainda sem avaliações"}
                </div>

                <span className="movie-details__rating-count">
                  {movie.totalRatings}{" "}
                  {movie.totalRatings === 1 ? "avaliação" : "avaliações"}
                </span>
              </div>
            </section>

            <section className="movie-details__synopsis">
              <h2>Sinopse</h2>
              <p>{movie.synopsis || "Sinopse não disponível."}</p>
            </section>

            <section className="movie-details__reviews">
              <h2>Avaliações dos usuários</h2>

              <div aria-live="polite" aria-busy={reviewsLoading}>
                {reviewsLoading ? (
                  <p role="status">Carregando avaliações...</p>
                ) : reviewsError ? (
                  <p className="movie-details__feedback--error" role="alert">
                    Não foi possível carregar as avaliações. Tente novamente
                    mais tarde.
                  </p>
                ) : reviews.length === 0 ? (
                  <p className="movie-details__empty" role="status">
                    Este filme ainda não possui avaliações.
                  </p>
                ) : (
                  <div className="movie-details__reviews-list">
                    {reviews.map((review) => (
                      <article
                        className="movie-details__review"
                        key={review.id}
                      >
                        <div className="movie-details__review-header">
                          <h3>{review.usuario_nome}</h3>
                          <span>★ {Number(review.nota).toFixed(1)}</span>
                        </div>

                        <p>
                          {review.comentario ||
                            "Este usuário não deixou um comentário."}
                        </p>

                        <time dateTime={review.atualizado_em}>
                          {formatDate(review.atualizado_em)}
                        </time>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="movie-details__rating-form">
              <h2>
                {myRating ? "Atualizar minha avaliação" : "Avalie este filme"}
              </h2>

              {isAuthenticated ? (
                <form onSubmit={handleSubmitRating}>
                  <label htmlFor="movie-rating">Sua nota</label>

                  <select
                    id="movie-rating"
                    value={rating}
                    onChange={(event) => setRating(event.target.value)}
                    required
                  >
                    <option value="">Selecione uma nota</option>
                    {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((value) => (
                      <option key={value} value={value}>
                        {value.toFixed(1)}
                      </option>
                    ))}
                  </select>

                  <label htmlFor="movie-comment">Comentário (opcional)</label>

                  <textarea
                    id="movie-comment"
                    value={comentario}
                    onChange={(event) => setComentario(event.target.value)}
                    maxLength={1000}
                    rows={4}
                    placeholder="Compartilhe sua opinião sobre o filme..."
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    aria-busy={submitting}
                  >
                    {submitting
                      ? "Salvando..."
                      : myRating
                        ? "Atualizar avaliação"
                        : "Enviar avaliação"}
                  </button>

                  {feedback && (
                    <p className="movie-details__feedback" role={feedbackType}>
                      {feedback}
                    </p>
                  )}
                </form>
              ) : (
                <p>
                  <Link to="/entrar">Entre na sua conta</Link> para avaliar este
                  filme.
                </p>
              )}
            </section>
          </>
        ) : null}
      </main>

      <Footer />
    </>
  );
}

export default MovieDetails;
