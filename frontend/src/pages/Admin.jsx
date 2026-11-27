import { useCallback, useEffect, useState } from "react";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../contexts/useAuth.js";
import {
  getAdminMovies,
  getAdminDirectors,
  getAdminGenres,
  createAdminMovie,
  updateAdminMovie,
  updateAdminMovieStatus,
  createAdminDirector,
  createAdminGenre,
  updateAdminGenreStatus,
} from "../services/api.js";
import "../styles/components/Admin.css";

const initialFormData = {
  titulo: "",
  titulo_original: "",
  sinopse: "",
  data_lancamento: "",
  duracao: "",
  poster_url: "",
  diretor_id: "",
};

function Admin() {
  const { token } = useAuth();

  const [activeTab, setActiveTab] = useState("filmes");

  const [movies, setMovies] = useState([]);
  const [directors, setDirectors] = useState([]);
  const [genres, setGenres] = useState([]);

  const [loadingMovies, setLoadingMovies] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [moviesError, setMoviesError] = useState("");
  const [optionsError, setOptionsError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(initialFormData);
  const [selectedGenres, setSelectedGenres] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");

  const tabs = [
    { id: "filmes", label: "Filmes" },
    { id: "diretores", label: "Diretores" },
    { id: "generos", label: "Gêneros" },
  ];

  const [editingMovieId, setEditingMovieId] = useState(null);

  const [showDirectorForm, setShowDirectorForm] = useState(false);
  const [directorName, setDirectorName] = useState("");
  const [loadingDirectors, setLoadingDirectors] = useState(false);
  const [directorError, setDirectorError] = useState("");
  const [directorSuccess, setDirectorSuccess] = useState("");
  const [submittingDirector, setSubmittingDirector] = useState(false);

  const activeGenres = genres.filter((genre) => genre.ativo);

  const [showGenreForm, setShowGenreForm] = useState(false);
  const [genreName, setGenreName] = useState("");
  const [loadingGenres, setLoadingGenres] = useState(false);
  const [genreError, setGenreError] = useState("");
  const [genreSuccess, setGenreSuccess] = useState("");
  const [submittingGenre, setSubmittingGenre] = useState(false);

  const loadMovies = useCallback(async () => {
    try {
      setLoadingMovies(true);
      setMoviesError("");

      const data = await getAdminMovies(token);
      setMovies(data);
    } catch (error) {
      setMoviesError(error.message);
    } finally {
      setLoadingMovies(false);
    }
  }, [token]);

  const loadFormOptions = useCallback(async () => {
    try {
      setLoadingOptions(true);
      setLoadingDirectors(true);
      setOptionsError("");
      setDirectorError("");

      const [directorsData, genresData] = await Promise.all([
        getAdminDirectors(token),
        getAdminGenres(token),
      ]);

      setDirectors(directorsData);
      setGenres(genresData);
    } catch (error) {
      setOptionsError(error.message);
      setDirectorError(error.message);
    } finally {
      setLoadingOptions(false);
      setLoadingDirectors(false);
    }
  }, [token]);

  const loadDirectors = useCallback(async () => {
    try {
      setLoadingDirectors(true);
      setDirectorError("");

      const data = await getAdminDirectors(token);
      setDirectors(data);
    } catch (error) {
      setDirectorError(error.message);
    } finally {
      setLoadingDirectors(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;

      loadMovies();
      loadFormOptions();
    });

    return () => {
      cancelled = true;
    };
  }, [token, loadMovies, loadFormOptions]);

  function formatReleaseDate(date) {
    if (!date) return "Não informada";

    const dateOnly = String(date).slice(0, 10);
    const [year, month, day] = dateOnly.split("-");

    if (!year || !month || !day) {
      return "Data inválida";
    }

    return `${day}/${month}/${year}`;
  }

  function handleInputChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleGenreChange(genreId) {
    const normalizedId = Number(genreId);

    setSelectedGenres((current) =>
      current.includes(normalizedId)
        ? current.filter((id) => id !== normalizedId)
        : [...current, normalizedId],
    );
  }

  function resetForm() {
    setFormData(initialFormData);
    setSelectedGenres([]);
    setEditingMovieId(null);
    setSubmitError("");
    setSubmitSuccess("");
  }

  function handleEditMovie(movie) {
    setEditingMovieId(movie.id);

    setFormData({
      titulo: movie.titulo || "",
      titulo_original: movie.titulo_original || "",
      sinopse: movie.sinopse || "",
      data_lancamento: movie.data_lancamento
        ? String(movie.data_lancamento).slice(0, 10)
        : "",
      duracao: String(movie.duracao || ""),
      poster_url: movie.poster_url || "",
      diretor_id: String(movie.diretor_id || ""),
    });

    setSelectedGenres(movie.generos?.map((genre) => Number(genre.id)) || []);

    setSubmitError("");
    setSubmitSuccess("");
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSubmitting(true);
    setSubmitError("");
    setSubmitSuccess("");

    try {
      const movieData = {
        ...formData,
        duracao: Number(formData.duracao),
        diretor_id: Number(formData.diretor_id),
        generos: selectedGenres,
      };

      let response;

      if (editingMovieId) {
        response = await updateAdminMovie(editingMovieId, movieData, token);
      } else {
        response = await createAdminMovie(movieData, token);
      }

      setSubmitSuccess(
        response.message ||
          (editingMovieId
            ? "Filme atualizado com sucesso."
            : "Filme cadastrado com sucesso."),
      );

      resetForm();
      setShowForm(false);

      await loadMovies();
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleMovieStatus(movie) {
    const newStatus = !movie.ativo;

    const confirmationMessage = newStatus
      ? `Deseja reativar o filme "${movie.titulo}"?`
      : `Deseja desativar o filme "${movie.titulo}"?`;

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) return;

    try {
      setMoviesError("");

      const response = await updateAdminMovieStatus(movie.id, newStatus, token);

      await loadMovies();

      setSubmitSuccess(response.message);
    } catch (error) {
      setMoviesError(error.message);
    }
  }

  async function handleDirectorSubmit(event) {
    event.preventDefault();

    setSubmittingDirector(true);
    setDirectorError("");
    setDirectorSuccess("");

    try {
      const response = await createAdminDirector(
        { nome: directorName.trim() },
        token,
      );

      setDirectorSuccess(response.message);
      setDirectorName("");

      await loadDirectors();
    } catch (error) {
      setDirectorError(error.message);
    } finally {
      setSubmittingDirector(false);
    }
  }

  async function loadGenres() {
    try {
      setLoadingGenres(true);
      setGenreError("");

      const data = await getAdminGenres(token);
      setGenres(data);
    } catch (error) {
      setGenreError(error.message);
    } finally {
      setLoadingGenres(false);
    }
  }

  async function handleGenreSubmit(event) {
    event.preventDefault();

    setSubmittingGenre(true);
    setGenreError("");
    setGenreSuccess("");

    try {
      const response = await createAdminGenre(
        { nome: genreName.trim() },
        token,
      );

      setGenreSuccess(response.message);
      setGenreName("");

      await loadGenres();
      await loadFormOptions();
    } catch (error) {
      setGenreError(error.message);
    } finally {
      setSubmittingGenre(false);
    }
  }

  async function handleToggleGenreStatus(genre) {
    const newStatus = !genre.ativo;

    const confirmationMessage = newStatus
      ? `Deseja reativar o gênero "${genre.nome}"?`
      : `Deseja desativar o gênero "${genre.nome}"?`;

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) return;

    try {
      setGenreError("");
      setGenreSuccess("");

      const response = await updateAdminGenreStatus(genre.id, newStatus, token);

      setGenreSuccess(response.message);

      await loadGenres();
      await loadFormOptions();
    } catch (error) {
      setGenreError(error.message);
    }
  }

  return (
    <>
      <Header />

      <main className="admin">
        <section className="admin__intro">
          <span className="admin__eyebrow">CINETRACK / ADMINISTRAÇÃO</span>

          <h1 className="admin__title">Painel administrativo</h1>

          <p className="admin__description">
            Gerencie o catálogo cinematográfico do CineTrack.
          </p>
        </section>

        <section className="admin__content">
          <nav className="admin__tabs" aria-label="Gerenciamento do catálogo">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`admin__tab ${
                  activeTab === tab.id ? "admin__tab--active" : ""
                }`}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={activeTab === tab.id}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="admin__workspace">
            {activeTab === "filmes" && (
              <section>
                <div className="admin__section-header">
                  <div>
                    <h2>Gerenciamento de filmes</h2>
                    <p>Consulte e gerencie os filmes do catálogo.</p>
                  </div>

                  <button
                    type="button"
                    className="admin__action-button"
                    onClick={() => {
                      setShowForm((current) => !current);
                      setSubmitError("");
                      setSubmitSuccess("");
                    }}
                  >
                    {showForm ? "Fechar formulário" : "Cadastrar filme"}
                  </button>
                </div>

                {submitSuccess && (
                  <p className="admin__success" role="status">
                    {submitSuccess}
                  </p>
                )}

                {showForm && (
                  <form className="admin__form" onSubmit={handleSubmit}>
                    <h3>{editingMovieId ? "Editar filme" : "Novo filme"}</h3>

                    <div className="admin__form-grid">
                      <label className="admin__field">
                        <span>Título *</span>
                        <input
                          type="text"
                          name="titulo"
                          value={formData.titulo}
                          onChange={handleInputChange}
                          maxLength={200}
                          required
                        />
                      </label>

                      <label className="admin__field">
                        <span>Título original</span>
                        <input
                          type="text"
                          name="titulo_original"
                          value={formData.titulo_original}
                          onChange={handleInputChange}
                          maxLength={200}
                        />
                      </label>

                      <label className="admin__field admin__field--full">
                        <span>Sinopse</span>
                        <textarea
                          name="sinopse"
                          value={formData.sinopse}
                          onChange={handleInputChange}
                          rows={4}
                        />
                      </label>

                      <label className="admin__field">
                        <span>Data de lançamento *</span>
                        <input
                          type="date"
                          name="data_lancamento"
                          value={formData.data_lancamento}
                          onChange={handleInputChange}
                          required
                        />
                      </label>

                      <label className="admin__field">
                        <span>Duração (minutos) *</span>
                        <input
                          type="number"
                          name="duracao"
                          value={formData.duracao}
                          onChange={handleInputChange}
                          min="1"
                          step="1"
                          required
                        />
                      </label>

                      <label className="admin__field admin__field--full">
                        <span>Diretor *</span>
                        <select
                          name="diretor_id"
                          value={formData.diretor_id}
                          onChange={handleInputChange}
                          required
                        >
                          <option value="">Selecione um diretor</option>

                          {directors.map((director) => (
                            <option key={director.id} value={director.id}>
                              {director.nome}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="admin__field admin__field--full">
                        <span>Gêneros</span>

                        {loadingOptions && (
                          <p>Carregando diretores e gêneros...</p>
                        )}

                        {optionsError && (
                          <p className="admin__error" role="alert">
                            {optionsError}
                          </p>
                        )}

                        {!loadingOptions && activeGenres.length === 0 && (
                          <p>Nenhum gênero ativo disponível.</p>
                        )}

                        <div className="admin__genre-options">
                          {activeGenres.map((genre) => (
                            <label
                              key={genre.id}
                              className="admin__genre-option"
                            >
                              <input
                                type="checkbox"
                                checked={selectedGenres.includes(
                                  Number(genre.id),
                                )}
                                onChange={() => handleGenreChange(genre.id)}
                              />
                              <span>{genre.nome}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <label className="admin__field admin__field--full">
                        <span>URL ou caminho do pôster</span>
                        <input
                          type="text"
                          name="poster_url"
                          value={formData.poster_url}
                          onChange={handleInputChange}
                          maxLength={500}
                          placeholder="/posters/nome-do-filme.webp"
                        />
                      </label>
                    </div>

                    {submitError && (
                      <p className="admin__error" role="alert">
                        {submitError}
                      </p>
                    )}

                    <div className="admin__form-actions">
                      <button
                        type="button"
                        className="admin__cancel-button"
                        onClick={() => {
                          resetForm();
                          setShowForm(false);
                        }}
                        disabled={submitting}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        className="admin__action-button"
                        disabled={submitting || loadingOptions}
                      >
                        {submitting
                          ? "Salvando..."
                          : editingMovieId
                            ? "Salvar alterações"
                            : "Salvar filme"}
                      </button>
                    </div>
                  </form>
                )}

                {loadingMovies && <p>Carregando filmes...</p>}

                {moviesError && (
                  <p role="alert" className="admin__error">
                    {moviesError}
                  </p>
                )}

                {!loadingMovies && !moviesError && movies.length === 0 && (
                  <p>Nenhum filme cadastrado.</p>
                )}

                {!loadingMovies && !moviesError && movies.length > 0 && (
                  <div className="admin__table-wrapper">
                    <table className="admin__table">
                      <thead>
                        <tr>
                          <th>Título</th>
                          <th>Diretor</th>
                          <th>Lançamento</th>
                          <th>Duração</th>
                          <th>Status</th>
                          <th>Ações</th>
                        </tr>
                      </thead>

                      <tbody>
                        {movies.map((movie) => (
                          <tr key={movie.id}>
                            <td>
                              <div className="admin__movie-title">
                                <strong>{movie.titulo}</strong>

                                {movie.titulo_original && (
                                  <span>{movie.titulo_original}</span>
                                )}
                              </div>
                            </td>

                            <td>{movie.diretor}</td>
                            <td>{formatReleaseDate(movie.data_lancamento)}</td>
                            <td>{movie.duracao} min</td>

                            <td>
                              <span
                                className={`admin__status ${
                                  movie.ativo
                                    ? "admin__status--active"
                                    : "admin__status--inactive"
                                }`}
                              >
                                {movie.ativo ? "Ativo" : "Inativo"}
                              </span>
                            </td>

                            <td>
                              <div className="admin__table-actions">
                                <button
                                  type="button"
                                  className="admin__edit-button"
                                  onClick={() => handleEditMovie(movie)}
                                >
                                  Editar
                                </button>

                                <button
                                  type="button"
                                  className={
                                    movie.ativo
                                      ? "admin__status-button admin__status-button--deactivate"
                                      : "admin__status-button admin__status-button--activate"
                                  }
                                  onClick={() => handleToggleMovieStatus(movie)}
                                >
                                  {movie.ativo ? "Desativar" : "Reativar"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === "diretores" && (
              <section>
                <div className="admin__section-header">
                  <div>
                    <h2>Gerenciamento de diretores</h2>
                    <p>Consulte e cadastre diretores do catálogo.</p>
                  </div>

                  <button
                    type="button"
                    className="admin__action-button"
                    onClick={() => {
                      setShowDirectorForm((current) => !current);
                      setDirectorError("");
                      setDirectorSuccess("");
                    }}
                  >
                    {showDirectorForm
                      ? "Fechar formulário"
                      : "Cadastrar diretor"}
                  </button>
                </div>

                {directorSuccess && (
                  <p className="admin__success" role="status">
                    {directorSuccess}
                  </p>
                )}

                {showDirectorForm && (
                  <form className="admin__form" onSubmit={handleDirectorSubmit}>
                    <h3>Novo diretor</h3>

                    <label className="admin__field">
                      <span>Nome do diretor *</span>

                      <input
                        type="text"
                        value={directorName}
                        onChange={(event) =>
                          setDirectorName(event.target.value)
                        }
                        maxLength={150}
                        required
                      />
                    </label>

                    {directorError && (
                      <p className="admin__error" role="alert">
                        {directorError}
                      </p>
                    )}

                    <div className="admin__form-actions">
                      <button
                        type="button"
                        className="admin__cancel-button"
                        onClick={() => {
                          setShowDirectorForm(false);
                          setDirectorName("");
                          setDirectorError("");
                        }}
                        disabled={submittingDirector}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        className="admin__action-button"
                        disabled={submittingDirector}
                      >
                        {submittingDirector
                          ? "Cadastrando..."
                          : "Salvar diretor"}
                      </button>
                    </div>
                  </form>
                )}

                {loadingDirectors && <p>Carregando diretores...</p>}

                {directorError && !showDirectorForm && (
                  <p className="admin__error" role="alert">
                    {directorError}
                  </p>
                )}

                {!loadingDirectors && directors.length === 0 && (
                  <p>Nenhum diretor cadastrado.</p>
                )}

                {!loadingDirectors && directors.length > 0 && (
                  <div className="admin__table-wrapper">
                    <table className="admin__table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Nome do diretor</th>
                        </tr>
                      </thead>

                      <tbody>
                        {directors.map((director) => (
                          <tr key={director.id}>
                            <td>{director.id}</td>
                            <td>{director.nome}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === "generos" && (
              <section>
                <div className="admin__section-header">
                  <div>
                    <h2>Gerenciamento de gêneros</h2>
                    <p>
                      Cadastre, consulte e gerencie os gêneros cinematográficos.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="admin__action-button"
                    onClick={() => {
                      setShowGenreForm((current) => !current);
                      setGenreError("");
                      setGenreSuccess("");
                    }}
                  >
                    {showGenreForm ? "Fechar formulário" : "Cadastrar gênero"}
                  </button>
                </div>

                {genreSuccess && (
                  <p className="admin__success" role="status">
                    {genreSuccess}
                  </p>
                )}

                {showGenreForm && (
                  <form className="admin__form" onSubmit={handleGenreSubmit}>
                    <h3>Novo gênero</h3>

                    <label className="admin__field">
                      <span>Nome do gênero *</span>

                      <input
                        type="text"
                        value={genreName}
                        onChange={(event) => setGenreName(event.target.value)}
                        maxLength={50}
                        required
                      />
                    </label>

                    {genreError && (
                      <p className="admin__error" role="alert">
                        {genreError}
                      </p>
                    )}

                    <div className="admin__form-actions">
                      <button
                        type="button"
                        className="admin__cancel-button"
                        onClick={() => {
                          setShowGenreForm(false);
                          setGenreName("");
                          setGenreError("");
                        }}
                        disabled={submittingGenre}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        className="admin__action-button"
                        disabled={submittingGenre}
                      >
                        {submittingGenre ? "Cadastrando..." : "Salvar gênero"}
                      </button>
                    </div>
                  </form>
                )}

                {genreError && !showGenreForm && (
                  <p className="admin__error" role="alert">
                    {genreError}
                  </p>
                )}

                {loadingGenres && <p>Carregando gêneros...</p>}

                {!loadingGenres && genres.length === 0 && (
                  <p>Nenhum gênero cadastrado.</p>
                )}

                {!loadingGenres && genres.length > 0 && (
                  <div className="admin__table-wrapper">
                    <table className="admin__table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Nome do gênero</th>
                          <th>Status</th>
                          <th>Ações</th>
                        </tr>
                      </thead>

                      <tbody>
                        {genres.map((genre) => (
                          <tr key={genre.id}>
                            <td>{genre.id}</td>

                            <td>{genre.nome}</td>

                            <td>
                              <span
                                className={`admin__status ${
                                  genre.ativo
                                    ? "admin__status--active"
                                    : "admin__status--inactive"
                                }`}
                              >
                                {genre.ativo ? "Ativo" : "Inativo"}
                              </span>
                            </td>

                            <td>
                              <button
                                type="button"
                                className={
                                  genre.ativo
                                    ? "admin__status-button admin__status-button--deactivate"
                                    : "admin__status-button admin__status-button--activate"
                                }
                                onClick={() => handleToggleGenreStatus(genre)}
                              >
                                {genre.ativo ? "Desativar" : "Reativar"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Admin;
