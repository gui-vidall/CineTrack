import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getGenres } from "../../services/api.js";
import "../../styles/components/Genres.css";

function Genres() {
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchGenres() {
      try {
        setLoading(true);
        setError(false);

        const data = await getGenres();

        if (active) {
          setGenres(data);
        }
      } catch (error) {
        console.error("Erro ao buscar gêneros:", error);

        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchGenres();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="genres" aria-labelledby="genres-title">
      <div className="genres__header">
        <span className="genres__eyebrow">EXPLORE O CATÁLOGO</span>

        <h2 id="genres-title">Explore por gênero</h2>

        <p>Encontre histórias de acordo com seu estilo cinematográfico.</p>
      </div>

      <div className="genres__grid" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p role="status">Carregando gêneros...</p>
        ) : error ? (
          <p role="alert">
            Não foi possível carregar os gêneros. Tente novamente mais tarde.
          </p>
        ) : genres.length > 0 ? (
          genres.map((genre) => (
            <Link
              to={`/filmes?genero=${encodeURIComponent(genre.nome)}`}
              className="genres__item"
              key={genre.id}
            >
              <h3>{genre.nome}</h3>
            </Link>
          ))
        ) : (
          <p role="status">Nenhum gênero disponível no momento.</p>
        )}
      </div>
    </section>
  );
}

export default Genres;
