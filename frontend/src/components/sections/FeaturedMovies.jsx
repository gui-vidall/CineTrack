import { useEffect, useState } from "react";
import "../../styles/components/FeaturedMovies.css";
import MovieCard from "../ui/MovieCard.jsx";
import { Link } from "react-router-dom";
import { getMovies } from "../../services/api.js";

function getRandomMovies(movies, quantity = 4) {
  const shuffledMovies = [...movies];

  for (let i = shuffledMovies.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));

    [shuffledMovies[i], shuffledMovies[randomIndex]] = [
      shuffledMovies[randomIndex],
      shuffledMovies[i],
    ];
  }

  return shuffledMovies.slice(0, quantity);
}

function FeaturedMovies() {
  const [featuredMovies, setFeaturedMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchFeaturedMovies() {
      try {
        setLoading(true);
        setError(null);

        const data = await getMovies();

        const formattedMovies = getRandomMovies(data, 4).map((movie) => ({
          id: movie.id,
          title: movie.titulo,
          year: new Date(movie.data_lancamento).getUTCFullYear(),
          genre: movie.generos.join(", "),
          rating: Number(movie.media_avaliacoes),
          totalRatings: Number(movie.total_avaliacoes),
          poster: movie.poster_url,
          director: movie.diretor,
          synopsis: movie.sinopse,
        }));

        if (active) {
          setFeaturedMovies(formattedMovies);
        }
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchFeaturedMovies();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      className="featured-movies"
      aria-labelledby="featured-movies-title"
    >
      <div className="featured-movies__header">
        <div>
          <span className="featured-movies__eyebrow">SELEÇÃO CINETRACK</span>

          <h2 id="featured-movies-title">Filmes em destaque</h2>

          <p>Histórias, diretores e obras que merecem sua atenção.</p>
        </div>

        <Link to="/filmes" className="featured-movies__link">
          Ver todos os filmes
        </Link>
      </div>

      <div
        className="featured-movies__grid"
        aria-live="polite"
        aria-busy={loading}
      >
        {loading ? (
          <p role="status">Carregando filmes...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : featuredMovies.length > 0 ? (
          featuredMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))
        ) : (
          <p role="status">Nenhum filme em destaque no momento.</p>
        )}
      </div>
    </section>
  );
}

export default FeaturedMovies;
