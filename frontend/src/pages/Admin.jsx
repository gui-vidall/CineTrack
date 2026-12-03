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
  updateAdminDirector,
  updateAdminDirectorStatus,
  createAdminGenre,
  updateAdminGenre,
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
  const [updatingMovieStatusId, setUpdatingMovieStatusId] = useState(null);
  const [updatingGenreStatusId, setUpdatingGenreStatusId] = useState(null);

  const [showDirectorForm, setShowDirectorForm] = useState(false);
  const [directorName, setDirectorName] = useState("");
  const [loadingDirectors, setLoadingDirectors] = useState(false);
  const [directorError, setDirectorError] = useState("");
  const [directorSuccess, setDirectorSuccess] = useState("");
  const [submittingDirector, setSubmittingDirector] = useState(false);
  const [editingDirectorId, setEditingDirectorId] = useState(null);
  const [updatingDirectorStatusId, setUpdatingDirectorStatusId] =
    useState(null);

  const activeGenres = genres.filter((genre) => genre.ativo);
  const activeDirectors = directors.filter((director) => director.ativo);

  const [showGenreForm, setShowGenreForm] = useState(false);
  const [genreName, setGenreName] = useState("");
  const [loadingGenres, setLoadingGenres] = useState(false);
  const [genreError, setGenreError] = useState("");
  const [genreSuccess, setGenreSuccess] = useState("");
  const [submittingGenre, setSubmittingGenre] = useState(false);
  const [editingGenreId, setEditingGenreId] = useState(null);

  const loadMovies = useCallback(
    async (isActive = () => true) => {
      try {
        if (isActive()) {
          setLoadingMovies(true);
          setMoviesError("");
        }

        const data = await getAdminMovies(token);

        if (isActive()) {
          setMovies(data);
        }
        return true;
      } catch (error) {
        console.error("Erro ao carregar filmes:", error);

        if (isActive()) {
          setMoviesError(
            "Não foi possível carregar os filmes. Tente novamente.",
          );
        }

        return false;
      } finally {
        if (isActive()) {
          setLoadingMovies(false);
        }
      }
    },
    [token],
  );

  const loadFormOptions = useCallback(
    async (isActive = () => true) => {
      try {
        if (isActive()) {
          setLoadingOptions(true);
          setLoadingDirectors(true);
          setOptionsError("");
          setDirectorError("");
        }

        const [directorsData, genresData] = await Promise.all([
          getAdminDirectors(token),
          getAdminGenres(token),
        ]);

        if (isActive()) {
          setDirectors(directorsData);
          setGenres(genresData);
        }

        return true; // Adicionado após carregar os dados com sucesso
      } catch (error) {
        console.error("Erro ao carregar diretores e gêneros:", error);

        if (isActive()) {
          const message =
            "Não foi possível carregar diretores e gêneros. Tente novamente.";

          setOptionsError(message);
          setDirectorError(message);
        }

        return false;
      } finally {
        if (isActive()) {
          setLoadingOptions(false);
          setLoadingDirectors(false);
        }
      }
    },
    [token],
  );

  const loadDirectors = useCallback(
    async (isActive = () => true) => {
      try {
        if (isActive()) {
          setLoadingDirectors(true);
          setDirectorError("");
        }

        const data = await getAdminDirectors(token);

        if (isActive()) {
          setDirectors(data);
        }

        return true;
      } catch (error) {
        console.error("Erro ao carregar diretores:", error);

        if (isActive()) {
          setDirectorError(
            "Não foi possível carregar os diretores. Tente novamente.",
          );
        }

        return false;
      } finally {
        if (isActive()) {
          setLoadingDirectors(false);
        }
      }
    },
    [token],
  );

  useEffect(() => {
    if (!token) return;

    let active = true;

    const timeoutId = setTimeout(() => {
      loadMovies(() => active);
      loadFormOptions(() => active);
    }, 0);

    return () => {
      active = false;
      clearTimeout(timeoutId);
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

      const successMessage =
        response.message ||
        (editingMovieId
          ? "Filme atualizado com sucesso."
          : "Filme cadastrado com sucesso.");

      resetForm();
      setShowForm(false);

      const moviesLoaded = await loadMovies();

      setSubmitSuccess(
        moviesLoaded
          ? successMessage
          : `${successMessage} Porém, não foi possível atualizar a tabela. Tente recarregar os filmes.`,
      );

      if (!moviesLoaded) {
        setSubmitSuccess(
          "Filme salvo com sucesso, mas não foi possível atualizar a tabela. Tente recarregar os filmes.",
        );
      }
    } catch (error) {
      console.error("Erro ao salvar filme:", error);

      setSubmitError(
        editingMovieId
          ? "Não foi possível atualizar o filme. Verifique os dados e tente novamente."
          : "Não foi possível cadastrar o filme. Verifique os dados e tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleMovieStatus(movie) {
    if (updatingMovieStatusId !== null) return;

    const newStatus = !movie.ativo;

    const confirmationMessage = newStatus
      ? `Deseja reativar o filme "${movie.titulo}"?`
      : `Deseja desativar o filme "${movie.titulo}"?`;

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) return;

    try {
      setUpdatingMovieStatusId(movie.id);
      setMoviesError("");
      setSubmitSuccess("");

      const response = await updateAdminMovieStatus(movie.id, newStatus, token);

      const moviesLoaded = await loadMovies();

      setSubmitSuccess(
        moviesLoaded
          ? response.message
          : "Status do filme atualizado, mas não foi possível atualizar a tabela. Tente recarregar os filmes.",
      );
    } catch (error) {
      console.error("Erro ao atualizar status do filme:", error);

      setMoviesError(
        "Não foi possível atualizar o status do filme. Tente novamente.",
      );
    } finally {
      setUpdatingMovieStatusId(null);
    }
  }

  async function handleDirectorSubmit(event) {
    event.preventDefault();

    const isEditing = editingDirectorId !== null;

    setSubmittingDirector(true);
    setDirectorError("");
    setDirectorSuccess("");

    try {
      let response;

      if (isEditing) {
        response = await updateAdminDirector(
          editingDirectorId,
          { nome: directorName.trim() },
          token,
        );
      } else {
        response = await createAdminDirector(
          { nome: directorName.trim() },
          token,
        );
      }

      setDirectorName("");
      setEditingDirectorId(null);
      setShowDirectorForm(false);

      const directorsLoaded = await loadDirectors();

      setDirectorSuccess(
        directorsLoaded
          ? response.message
          : `Diretor ${isEditing ? "atualizado" : "cadastrado"} com sucesso, mas não foi possível atualizar a tabela. Tente recarregar os diretores.`,
      );
    } catch (error) {
      console.error("Erro ao salvar diretor:", error);

      setDirectorError(
        isEditing
          ? "Não foi possível atualizar o diretor. Verifique o nome e tente novamente."
          : "Não foi possível cadastrar o diretor. Verifique o nome e tente novamente.",
      );
    } finally {
      setSubmittingDirector(false);
    }
  }

  function handleEditDirector(director) {
    setEditingDirectorId(director.id);
    setDirectorName(director.nome);
    setDirectorError("");
    setDirectorSuccess("");
    setShowDirectorForm(true);
  }

  async function handleToggleDirectorStatus(director) {
    if (updatingDirectorStatusId !== null) return;

    const newStatus = !director.ativo;

    const confirmationMessage = newStatus
      ? `Deseja reativar o diretor "${director.nome}"?`
      : `Deseja desativar o diretor "${director.nome}"?`;

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) return;

    try {
      setUpdatingDirectorStatusId(director.id);
      setDirectorError("");
      setDirectorSuccess("");

      const response = await updateAdminDirectorStatus(
        director.id,
        newStatus,
        token,
      );

      const directorsLoaded = await loadDirectors();

      setDirectorSuccess(
        directorsLoaded
          ? response.message
          : "Status do diretor atualizado, mas não foi possível atualizar a tabela. Tente recarregar os diretores.",
      );
    } catch (error) {
      console.error("Erro ao atualizar status do diretor:", error);

      setDirectorError(
        "Não foi possível atualizar o status do diretor. Tente novamente.",
      );
    } finally {
      setUpdatingDirectorStatusId(null);
    }
  }

  async function loadGenres() {
    try {
      setLoadingGenres(true);
      setGenreError("");

      const data = await getAdminGenres(token);

      setGenres(data);

      return true;
    } catch (error) {
      console.error("Erro ao carregar gêneros:", error);

      setGenreError("Não foi possível carregar os gêneros. Tente novamente.");

      return false;
    } finally {
      setLoadingGenres(false);
    }
  }

  async function handleGenreSubmit(event) {
    event.preventDefault();

    const isEditing = editingGenreId !== null;

    setSubmittingGenre(true);
    setGenreError("");
    setGenreSuccess("");

    try {
      let response;

      if (isEditing) {
        response = await updateAdminGenre(
          editingGenreId,
          { nome: genreName.trim() },
          token,
        );
      } else {
        response = await createAdminGenre({ nome: genreName.trim() }, token);
      }

      setGenreName("");
      setEditingGenreId(null);
      setShowGenreForm(false);

      const genresLoaded = await loadGenres();
      const optionsLoaded = await loadFormOptions();

      setGenreSuccess(
        genresLoaded && optionsLoaded
          ? response.message
          : `Gênero ${isEditing ? "atualizado" : "cadastrado"} com sucesso, mas não foi possível atualizar todas as informações do painel. Tente recarregar os dados.`,
      );
    } catch (error) {
      console.error("Erro ao salvar gênero:", error);

      setGenreError(
        isEditing
          ? "Não foi possível atualizar o gênero. Verifique o nome e tente novamente."
          : "Não foi possível cadastrar o gênero. Verifique o nome e tente novamente.",
      );
    } finally {
      setSubmittingGenre(false);
    }
  }

  function handleEditGenre(genre) {
    setEditingGenreId(genre.id);
    setGenreName(genre.nome);
    setGenreError("");
    setGenreSuccess("");
    setShowGenreForm(true);
  }

  async function handleToggleGenreStatus(genre) {
    if (updatingGenreStatusId !== null) return;

    const newStatus = !genre.ativo;

    const confirmationMessage = newStatus
      ? `Deseja reativar o gênero "${genre.nome}"?`
      : `Deseja desativar o gênero "${genre.nome}"?`;

    const confirmed = window.confirm(confirmationMessage);

    if (!confirmed) return;

    try {
      setUpdatingGenreStatusId(genre.id);
      setGenreError("");
      setGenreSuccess("");

      const response = await updateAdminGenreStatus(genre.id, newStatus, token);

      const genresLoaded = await loadGenres();
      const optionsLoaded = await loadFormOptions();

      setGenreSuccess(
        genresLoaded && optionsLoaded
          ? response.message
          : "Status do gênero atualizado, mas não foi possível atualizar todas as informações do painel. Tente recarregar os dados.",
      );
    } catch (error) {
      console.error("Erro ao atualizar status do gênero:", error);

      setGenreError(
        "Não foi possível atualizar o status do gênero. Tente novamente.",
      );
    } finally {
      setUpdatingGenreStatusId(null);
    }
  }

  function handleTabKeyDown(event) {
    const tabButtons = Array.from(
      event.currentTarget.querySelectorAll('[role="tab"]'),
    );

    const currentIndex = tabButtons.indexOf(document.activeElement);

    if (currentIndex === -1) return;

    let nextIndex;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (currentIndex + 1) % tabButtons.length;
        break;
      case "ArrowLeft":
        nextIndex = (currentIndex - 1 + tabButtons.length) % tabButtons.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabButtons.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();

    tabButtons[nextIndex].focus();
    setActiveTab(tabs[nextIndex].id);
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="admin">
        <section className="admin__intro">
          <span className="admin__eyebrow">CINETRACK / ADMINISTRAÇÃO</span>

          <h1 className="admin__title">Painel administrativo</h1>

          <p className="admin__description">
            Gerencie o catálogo cinematográfico do CineTrack.
          </p>
        </section>

        <section className="admin__content">
          <div
            className="admin__tabs"
            role="tablist"
            aria-label="Gerenciamento do catálogo"
            onKeyDown={handleTabKeyDown}
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`admin-tab-${tab.id}`}
                className={`admin__tab ${
                  activeTab === tab.id ? "admin__tab--active" : ""
                }`}
                onClick={() => setActiveTab(tab.id)}
                aria-selected={activeTab === tab.id}
                aria-controls={`admin-panel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="admin__workspace">
            {activeTab === "filmes" && (
              <section
                id="admin-panel-filmes"
                role="tabpanel"
                aria-labelledby="admin-tab-filmes"
                tabIndex={0}
              >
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
                    aria-expanded={showForm}
                    aria-controls="admin-movie-form"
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
                  <form
                    id="admin-movie-form"
                    className="admin__form"
                    onSubmit={handleSubmit}
                    aria-busy={submitting}
                    aria-labelledby="admin-movie-form-title"
                  >
                    <h3 id="admin-movie-form-title">
                      {editingMovieId ? "Editar filme" : "Novo filme"}
                    </h3>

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

                          {activeDirectors.map((director) => (
                            <option key={director.id} value={director.id}>
                              {director.nome}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="admin__field admin__field--full">
                        <span>Gêneros</span>

                        {loadingOptions && (
                          <p role="status">Carregando diretores e gêneros...</p>
                        )}

                        {optionsError && (
                          <p className="admin__error" role="alert">
                            {optionsError}
                          </p>
                        )}

                        {!loadingOptions && activeGenres.length === 0 && (
                          <p role="status">Nenhum gênero ativo disponível.</p>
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

                {loadingMovies && <p role="status">Carregando filmes...</p>}

                {moviesError && (
                  <p role="alert" className="admin__error">
                    {moviesError}
                  </p>
                )}

                {!loadingMovies && !moviesError && movies.length === 0 && (
                  <p role="status">Nenhum filme cadastrado.</p>
                )}

                {!loadingMovies && !moviesError && movies.length > 0 && (
                  <div
                    className="admin__table-wrapper"
                    tabIndex={0}
                    role="region"
                    aria-label="Tabela de dados administrativos"
                  >
                    <table
                      className="admin__table"
                      aria-label="Filmes cadastrados"
                    >
                      <thead>
                        <tr>
                          <th scope="col">Título</th>
                          <th scope="col">Diretor</th>
                          <th scope="col">Lançamento</th>
                          <th scope="col">Duração</th>
                          <th scope="col">Status</th>
                          <th scope="col">Ações</th>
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
                                  disabled={updatingMovieStatusId !== null}
                                  aria-busy={updatingMovieStatusId === movie.id}
                                >
                                  {updatingMovieStatusId === movie.id
                                    ? "Atualizando..."
                                    : movie.ativo
                                      ? "Desativar"
                                      : "Reativar"}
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
              <section
                id="admin-panel-diretores"
                role="tabpanel"
                aria-labelledby="admin-tab-diretores"
                tabIndex={0}
              >
                <div className="admin__section-header">
                  <div>
                    <h2>Gerenciamento de diretores</h2>
                    <p>Consulte e cadastre diretores do catálogo.</p>
                  </div>

                  <button
                    type="button"
                    className="admin__action-button"
                    onClick={() => {
                      if (showDirectorForm) {
                        setDirectorName("");
                        setEditingDirectorId(null);
                      }

                      setShowDirectorForm((current) => !current);
                      setDirectorError("");
                      setDirectorSuccess("");
                    }}
                    aria-expanded={showDirectorForm}
                    aria-controls="admin-director-form"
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
                  <form
                    id="admin-director-form"
                    className="admin__form"
                    onSubmit={handleDirectorSubmit}
                    aria-busy={submittingDirector}
                    aria-labelledby="admin-director-form-title"
                  >
                    <h3 id="admin-director-form-title">
                      {editingDirectorId ? "Editar diretor" : "Novo diretor"}
                    </h3>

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
                          setEditingDirectorId(null);
                          setDirectorError("");
                          setDirectorSuccess("");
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
                          ? "Salvando..."
                          : editingDirectorId
                            ? "Salvar alterações"
                            : "Salvar diretor"}
                      </button>
                    </div>
                  </form>
                )}

                {loadingDirectors && (
                  <p role="status">Carregando diretores...</p>
                )}

                {directorError && !showDirectorForm && (
                  <p className="admin__error" role="alert">
                    {directorError}
                  </p>
                )}

                {!loadingDirectors && directors.length === 0 && (
                  <p role="status">Nenhum diretor cadastrado.</p>
                )}

                {!loadingDirectors && directors.length > 0 && (
                  <div
                    className="admin__table-wrapper"
                    tabIndex={0}
                    role="region"
                    aria-label="Tabela de dados administrativos"
                  >
                    <table
                      className="admin__table"
                      aria-label="Diretores cadastrados"
                    >
                      <thead>
                        <tr>
                          <th scope="col">ID</th>
                          <th scope="col">Nome do diretor</th>
                          <th scope="col">Status</th>
                          <th scope="col">Ações</th>
                        </tr>
                      </thead>

                      <tbody>
                        {directors.map((director) => (
                          <tr key={director.id}>
                            <td>{director.id}</td>

                            <td>{director.nome}</td>

                            <td>
                              <span
                                className={`admin__status ${
                                  director.ativo
                                    ? "admin__status--active"
                                    : "admin__status--inactive"
                                }`}
                              >
                                {director.ativo ? "Ativo" : "Inativo"}
                              </span>
                            </td>

                            <td>
                              <div className="admin__table-actions">
                                <button
                                  type="button"
                                  className="admin__edit-button"
                                  onClick={() => handleEditDirector(director)}
                                  disabled={updatingDirectorStatusId !== null}
                                >
                                  Editar
                                </button>

                                <button
                                  type="button"
                                  className={
                                    director.ativo
                                      ? "admin__status-button admin__status-button--deactivate"
                                      : "admin__status-button admin__status-button--activate"
                                  }
                                  onClick={() =>
                                    handleToggleDirectorStatus(director)
                                  }
                                  disabled={updatingDirectorStatusId !== null}
                                  aria-busy={
                                    updatingDirectorStatusId === director.id
                                  }
                                >
                                  {updatingDirectorStatusId === director.id
                                    ? "Atualizando..."
                                    : director.ativo
                                      ? "Desativar"
                                      : "Reativar"}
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

            {activeTab === "generos" && (
              <section
                id="admin-panel-generos"
                role="tabpanel"
                aria-labelledby="admin-tab-generos"
                tabIndex={0}
              >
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
                      if (showGenreForm) {
                        setGenreName("");
                        setEditingGenreId(null);
                      }

                      setShowGenreForm((current) => !current);
                      setGenreError("");
                      setGenreSuccess("");
                    }}
                    aria-expanded={showGenreForm}
                    aria-controls="admin-genre-form"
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
                  <form
                    id="admin-genre-form"
                    className="admin__form"
                    onSubmit={handleGenreSubmit}
                    aria-busy={submittingGenre}
                    aria-labelledby="admin-genre-form-title"
                  >
                    <h3 id="admin-genre-form-title">
                      {editingGenreId ? "Editar gênero" : "Novo gênero"}
                    </h3>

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
                          setEditingGenreId(null);
                          setGenreError("");
                          setGenreSuccess("");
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
                        {submittingGenre
                          ? "Salvando..."
                          : editingGenreId
                            ? "Salvar alterações"
                            : "Salvar gênero"}
                      </button>
                    </div>
                  </form>
                )}

                {genreError && !showGenreForm && (
                  <p className="admin__error" role="alert">
                    {genreError}
                  </p>
                )}

                {loadingGenres && <p role="status">Carregando gêneros...</p>}

                {!loadingGenres && genres.length === 0 && (
                  <p role="status">Nenhum gênero cadastrado.</p>
                )}

                {!loadingGenres && genres.length > 0 && (
                  <div
                    className="admin__table-wrapper"
                    tabIndex={0}
                    role="region"
                    aria-label="Tabela de dados administrativos"
                  >
                    <table
                      className="admin__table"
                      aria-label="Gêneros cadastrados"
                    >
                      <thead>
                        <tr>
                          <th scope="col">ID</th>
                          <th scope="col">Nome do gênero</th>
                          <th scope="col">Status</th>
                          <th scope="col">Ações</th>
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
                              <div className="admin__table-actions">
                                <button
                                  type="button"
                                  className="admin__edit-button"
                                  onClick={() => handleEditGenre(genre)}
                                  disabled={updatingGenreStatusId !== null}
                                >
                                  Editar
                                </button>

                                <button
                                  type="button"
                                  className="admin__status-button"
                                  onClick={() => handleToggleGenreStatus(genre)}
                                  disabled={updatingGenreStatusId !== null}
                                  aria-busy={updatingGenreStatusId === genre.id}
                                >
                                  {genre.ativo ? "Desativar" : "Reativar"}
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
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Admin;
