import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import MovieCard from "../components/ui/MovieCard.jsx";
import { useEffect, useState } from "react";
import { getMovies, getGenres } from "../services/api.js";
import { useSearchParams } from "react-router-dom";
import "../styles/components/Movies.css";

function Movies() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [genres, setGenres] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    let active = true;

    async function fetchMovies() {
      try {
        setLoading(true);
        setError(null);

        const data = await getMovies();

        const formattedMovies = data.map((movie) => ({
          id: movie.id,
          title: movie.titulo,
          year: new Date(movie.data_lancamento).getUTCFullYear(),
          genres: movie.generos,
          genre: movie.generos.join(", "),
          rating: Number(movie.media_avaliacoes),
          totalRatings: Number(movie.total_avaliacoes),
          poster: movie.poster_url,
          director: movie.diretor,
          synopsis: movie.sinopse,
        }));

        if (active) {
          setMovies(formattedMovies);
        }
      } catch (error) {
        console.error("Erro ao carregar filmes:", error);

        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMovies();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchGenres() {
      try {
        const data = await getGenres();

        if (active) {
          setGenres(data);
        }
      } catch (error) {
        console.error("Erro ao buscar gêneros:", error);
      }
    }

    fetchGenres();

    return () => {
      active = false;
    };
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const selectedGenre = searchParams.get("genero") || "Todos";

  function handleGenreChange(event) {
    const genre = event.target.value;

    setSearchParams((params) => {
      const nextParams = new URLSearchParams(params);

      if (genre === "Todos") {
        nextParams.delete("genero");
      } else {
        nextParams.set("genero", genre);
      }

      return nextParams;
    });
  }

  const [sortBy, setSortBy] = useState("title");
  const filteredMovies = movies.filter((movie) => {
    const matchesSearch = movie.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesGenre =
      selectedGenre === "Todos" || movie.genres.includes(selectedGenre);

    return matchesSearch && matchesGenre;
  });
  const sortedMovies = [...filteredMovies].sort((a, b) => {
    if (sortBy === "title") {
      return a.title.localeCompare(b.title);
    }

    if (sortBy === "rating") {
      return b.rating - a.rating;
    }

    if (sortBy === "year") {
      return b.year - a.year;
    }

    return 0;
  });

  return (
    <>
      <Header />

      <main className="movies">
        <section className="movies__intro">
          <span className="movies__eyebrow">EXPLORE O CINEMA</span>

          <h1 className="movies__title">Explore o cinema.</h1>

          <p className="movies__description">
            Descubra histórias, diretores e novos universos cinematográficos.
          </p>
        </section>

        <section className="movies__catalog">
          <div className="movies__search">
            <label htmlFor="movie-search">Buscar filmes</label>

            <input
              type="search"
              id="movie-search"
              aria-label="Buscar filmes pelo título"
              placeholder="Digite o título de um filme..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="movies__filters">
            <div className="movies__filter">
              <label htmlFor="genre-filter">Gênero</label>

              <select
                id="genre-filter"
                value={selectedGenre}
                onChange={handleGenreChange}
              >
                <option value="Todos">Todos os gêneros</option>

                {genres.map((genre) => (
                  <option key={genre.id} value={genre.nome}>
                    {genre.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="movies__sort">
              <label htmlFor="movie-sort">Ordenar por</label>

              <select
                id="movie-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
              >
                <option value="title">Título (A–Z)</option>
                <option value="rating">Melhor avaliação</option>
                <option value="year">Ano de lançamento</option>
              </select>
            </div>
          </div>

          <div className="movies__catalog-header">
            <h2>Todos os filmes</h2>
            <span>
              {loading
                ? "Carregando..."
                : `${sortedMovies.length} filmes encontrados`}
            </span>
          </div>

          <div className="movies__grid" aria-live="polite" aria-busy={loading}>
            {loading ? (
              <p className="movies__empty">Carregando filmes...</p>
            ) : error ? (
              <p className="movies__empty" role="alert">
                Não foi possível carregar os filmes. Tente novamente mais tarde.
              </p>
            ) : sortedMovies.length > 0 ? (
              sortedMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))
            ) : (
              <p className="movies__empty">Nenhum filme encontrado.</p>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Movies;
