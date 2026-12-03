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
  const [error, setError] = useState(null);
  const [genres, setGenres] = useState([]);
  const [genresError, setGenresError] = useState(false);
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

        if (active) {
          setGenresError(true);
        }
      }
    }

    fetchGenres();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const genreParam = searchParams.get("genero");

    if (!genreParam || genres.length === 0 || genresError) {
      return;
    }

    const genreExists = genres.some((genre) => genre.nome === genreParam);

    if (!genreExists) {
      setSearchParams(
        (params) => {
          const nextParams = new URLSearchParams(params);
          nextParams.delete("genero");
          return nextParams;
        },
        { replace: true },
      );
    }
  }, [genres, genresError, searchParams, setSearchParams]);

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
  const normalizedSearchTerm = searchTerm.trim().toLocaleLowerCase("pt-BR");

  const filteredMovies = movies.filter((movie) => {
    const matchesSearch = movie.title
      .toLocaleLowerCase("pt-BR")
      .includes(normalizedSearchTerm);

    const matchesGenre =
      selectedGenre === "Todos" || movie.genres.includes(selectedGenre);

    return matchesSearch && matchesGenre;
  });
  const sortedMovies = [...filteredMovies].sort((a, b) => {
    if (sortBy === "title") {
      return a.title.localeCompare(b.title, "pt-BR", {
        sensitivity: "base",
      });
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
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="movies">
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
                disabled={genresError}
              >
                <option value="Todos">Todos os gêneros</option>

                {genres.map((genre) => (
                  <option key={genre.id} value={genre.nome}>
                    {genre.nome}
                  </option>
                ))}

                {genresError && (
                  <option value="" disabled>
                    Não foi possível carregar os gêneros
                  </option>
                )}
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
            <span role="status" aria-live="polite" aria-atomic="true">
              {loading
                ? "Carregando..."
                : `${sortedMovies.length} ${
                    sortedMovies.length === 1
                      ? "filme encontrado"
                      : "filmes encontrados"
                  }`}
            </span>
          </div>

          <div className="movies__grid" aria-live="polite" aria-busy={loading}>
            {loading ? (
              <p className="movies__empty" role="status">
                Carregando filmes...
              </p>
            ) : error ? (
              <p className="movies__empty" role="alert">
                Não foi possível carregar os filmes. Tente novamente mais tarde.
              </p>
            ) : sortedMovies.length > 0 ? (
              sortedMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))
            ) : (
              <p className="movies__empty" role="status">
                Nenhum filme encontrado.
              </p>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Movies;
