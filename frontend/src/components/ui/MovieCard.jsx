import "../../styles/components/MovieCard.css";
import { Link } from "react-router-dom";

function MovieCard({ movie }) {
  return (
    <Link to={`/filmes/${movie.id}`} className="movie-card__link">
      <article className="movie-card">
        <div className="movie-card__poster">
          <img
            src={
              movie.poster ||
              "https://placehold.co/400x600/1e2024/f1ede5?text=Imagem+indisponivel"
            }
            alt={`Pôster do filme ${movie.title}`}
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

        <div className="movie-card__info">
          <h3 className="movie-card__title">{movie.title}</h3>

          <p className="movie-card__metadata">
            {movie.year} · {movie.genre}
          </p>

          <div className="movie-card__rating">
            <span
              className="movie-card__average"
              aria-label={`Nota média ${movie.rating}`}
            >
              ★ {movie.rating}
            </span>

            {movie.totalRatings !== undefined && (
              <span className="movie-card__total-ratings">
                {movie.totalRatings} avaliações
              </span>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}

export default MovieCard;
