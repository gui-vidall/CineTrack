import { useEffect, useState } from "react";
import MovieCard from "../ui/MovieCard.jsx";
import { getMovieRanking } from "../../services/api.js";
import "../../styles/components/TopRatedMovies.css";

function TopRatedMovies() {
  const [topRatedMovies, setTopRatedMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchTopRatedMovies() {
      try {
        setLoading(true);
        setError(false);

        const data = await getMovieRanking();

        const formattedMovies = data.map((movie) => ({
          id: movie.id,
          title: movie.titulo,
          year: new Date(movie.data_lancamento).getUTCFullYear(),
          genre: movie.generos.join(", "),
          rating: Number(movie.media_avaliacoes),
          totalRatings: Number(movie.total_avaliacoes),
          poster: movie.poster_url,
          director: movie.diretor,
        }));

        if (active) {
          setTopRatedMovies(formattedMovies);
        }
      } catch (error) {
        console.error("Erro ao carregar ranking:", error);

        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchTopRatedMovies();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      className="top-rated-movies"
      aria-labelledby="top-rated-movies-title"
    >
      <div className="top-rated-movies__header">
        <div>
          <span className="top-rated-movies__eyebrow">
            AVALIAÇÕES DA COMUNIDADE
          </span>

          <h2 id="top-rated-movies-title">Mais bem avaliados</h2>

          <p>Os filmes favoritos da comunidade CineTrack.</p>
        </div>
      </div>

      <div
        className="top-rated-movies__grid"
        aria-live="polite"
        aria-busy={loading}
      >
        {loading ? (
          <p role="status">Carregando ranking...</p>
        ) : error ? (
          <p role="alert">
            Não foi possível carregar o ranking. Tente novamente mais tarde.
          </p>
        ) : topRatedMovies.length > 0 ? (
          topRatedMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))
        ) : (
          <p role="status">Nenhum filme no ranking no momento.</p>
        )}
      </div>
    </section>
  );
}

export default TopRatedMovies;
