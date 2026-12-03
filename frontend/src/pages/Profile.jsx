import { useEffect, useRef, useState } from "react";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../contexts/useAuth.js";
import {
  getProfile,
  updateProfile,
  getProfileStats,
  deactivateAccount,
} from "../services/api.js";
import { useNavigate } from "react-router-dom";
import "../styles/components/Profile.css";

function Profile() {
  const { token, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [showDeactivation, setShowDeactivation] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [deactivating, setDeactivating] = useState(false);
  const [deactivationError, setDeactivationError] = useState("");

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    nome: "",
    email: "",
    avatar_url: "",
  });
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState("");

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  const [avatarError, setAvatarError] = useState(false);
  const deactivationButtonRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

        const response = await getProfile(token);

        if (active) {
          setUser(response.usuario);

          setFormData({
            nome: response.usuario.nome || "",
            email: response.usuario.email || "",
            avatar_url: response.usuario.avatar_url || "",
          });
        }
      } catch (err) {
        console.error("Erro ao carregar perfil:", err);

        if (active) {
          setError("Não foi possível carregar seu perfil. Tente novamente.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    async function loadStats() {
      try {
        setStatsLoading(true);
        setStatsError("");

        const statsResponse = await getProfileStats(token);

        if (active) {
          setStats(statsResponse.estatisticas);
        }
      } catch (err) {
        console.error("Erro ao carregar estatísticas:", err);

        if (active) {
          setStatsError(
            "Não foi possível carregar suas estatísticas. Tente novamente.",
          );
        }
      } finally {
        if (active) {
          setStatsLoading(false);
        }
      }
    }

    if (token) {
      loadProfile();
      loadStats();
    }
    return () => {
      active = false;
    };
  }, [token]);

  function formatDate(date) {
    if (!date) return "Não disponível";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Não disponível";
    }

    return parsedDate.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleCancel() {
    setFormData({
      nome: user.nome || "",
      email: user.email || "",
      avatar_url: user.avatar_url || "",
    });

    setFeedback("");
    setFeedbackError("");
    setEditing(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setFeedback("");
      setFeedbackError("");

      const response = await updateProfile(
        {
          nome: formData.nome,
          email: formData.email,
          avatar_url: formData.avatar_url,
        },
        token,
      );

      setUser(response.usuario);
      updateUser(response.usuario);

      setFormData({
        nome: response.usuario.nome || "",
        email: response.usuario.email || "",
        avatar_url: response.usuario.avatar_url || "",
      });

      setEditing(false);
      setFeedback("Seus dados foram atualizados com sucesso!");
    } catch (err) {
      console.error("Erro ao atualizar perfil:", err);
      setFeedbackError(
        "Não foi possível atualizar seu perfil. Verifique os dados e tente novamente.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivateAccount(event) {
    event.preventDefault();

    try {
      setDeactivating(true);
      setDeactivationError("");

      await deactivateAccount(currentPassword, token);

      logout();
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Erro ao desativar conta:", err);
      setDeactivationError(
        "Não foi possível desativar sua conta. Verifique sua senha e tente novamente.",
      );
    } finally {
      setDeactivating(false);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="profile-page">
        <section className="profile-page__header">
          <span>SUA CONTA</span>
          <h1>Meu perfil</h1>
          <p>Suas informações pessoais no CineTrack.</p>
        </section>

        {!token ? (
          <p className="profile-page__feedback--error" role="alert">
            Sua sessão expirou. Faça login novamente.
          </p>
        ) : loading ? (
          <p role="status">Carregando seu perfil...</p>
        ) : error ? (
          <p className="profile-page__feedback--error" role="alert">
            {error}
          </p>
        ) : user ? (
          <>
            {feedback && (
              <p className="profile-page__feedback" role="status">
                {feedback}
              </p>
            )}

            {feedbackError && (
              <p className="profile-page__feedback--error" role="alert">
                {feedbackError}
              </p>
            )}

            <section className="profile-page__content">
              <div className="profile-page__avatar">
                {user.avatar_url && !avatarError ? (
                  <img
                    src={user.avatar_url}
                    alt={`Avatar de ${user.nome}`}
                    width="110"
                    height="110"
                    decoding="async"
                    onError={() => setAvatarError(true)}
                  />
                ) : (
                  <span>{user.nome?.charAt(0).toUpperCase()}</span>
                )}
              </div>

              <div className="profile-page__info">
                {editing ? (
                  <form
                    onSubmit={handleSubmit}
                    className="profile-page__form"
                    aria-busy={saving}
                  >
                    <label htmlFor="profile-name">Nome</label>
                    <input
                      id="profile-name"
                      type="text"
                      name="nome"
                      value={formData.nome}
                      onChange={handleChange}
                      maxLength={100}
                      required
                    />

                    <label htmlFor="profile-email">E-mail</label>
                    <input
                      id="profile-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      maxLength={255}
                      required
                    />

                    <label htmlFor="profile-avatar">URL do avatar</label>
                    <input
                      id="profile-avatar"
                      type="url"
                      name="avatar_url"
                      value={formData.avatar_url}
                      onChange={handleChange}
                      maxLength={500}
                      placeholder="https://exemplo.com/imagem.jpg"
                    />

                    <div className="profile-page__actions">
                      <button type="submit" disabled={saving}>
                        {saving ? "Salvando..." : "Salvar alterações"}
                      </button>

                      <button
                        type="button"
                        onClick={handleCancel}
                        disabled={saving}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <h2>{user.nome}</h2>
                    <p>{user.email}</p>

                    <span className="profile-page__badge">{user.perfil}</span>

                    <div className="profile-page__details">
                      <div>
                        <span>MEMBRO DESDE</span>
                        <p>{formatDate(user.criado_em)}</p>
                      </div>

                      <div>
                        <span>IDENTIFICAÇÃO</span>
                        <p>#{user.id}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="profile-page__edit-button"
                      onClick={() => {
                        setFeedback("");
                        setFeedbackError("");
                        setEditing(true);
                        setAvatarError(false);
                      }}
                    >
                      Editar perfil
                    </button>
                  </>
                )}
              </div>
            </section>

            <section className="profile-page__stats">
              <div className="profile-page__stats-header">
                <span>SUA ATIVIDADE</span>
                <h2>Meu acervo</h2>
                <p>Um resumo da sua jornada cinematográfica.</p>
              </div>

              {statsLoading ? (
                <p role="status">Carregando suas estatísticas...</p>
              ) : statsError ? (
                <p className="profile-page__feedback--error" role="alert">
                  {statsError}
                </p>
              ) : stats ? (
                <div className="profile-page__stats-grid" aria-live="polite">
                  <article className="profile-page__stat-card">
                    <span>AVALIAÇÕES</span>
                    <strong>{Number(stats.avaliacoes)}</strong>
                    <p>Filmes avaliados</p>
                  </article>

                  <article className="profile-page__stat-card">
                    <span>FAVORITOS</span>
                    <strong>{Number(stats.favoritos)}</strong>
                    <p>Filmes favoritos</p>
                  </article>

                  <article className="profile-page__stat-card">
                    <span>HISTÓRICO</span>
                    <strong>{Number(stats.historico)}</strong>
                    <p>Filmes assistidos</p>
                  </article>

                  <article className="profile-page__stat-card">
                    <span>LISTAS</span>
                    <strong>{Number(stats.listas)}</strong>
                    <p>Listas criadas</p>
                  </article>
                </div>
              ) : null}
            </section>

            <section className="profile-page__deactivation">
              <div>
                <span>GERENCIAMENTO DA CONTA</span>
                <h2>Desativar minha conta</h2>
                <p>
                  Essa ação impedirá seu acesso ao CineTrack. Seus registros
                  serão preservados, mas sua conta ficará inativa.
                </p>
              </div>

              {!showDeactivation ? (
                <button
                  type="button"
                  className="profile-page__deactivation-button"
                  onClick={() => {
                    setDeactivationError("");
                    setCurrentPassword("");
                    setShowDeactivation(true);
                  }}
                >
                  Desativar conta
                </button>
              ) : (
                <form
                  className="profile-page__deactivation-form"
                  onSubmit={handleDeactivateAccount}
                  aria-busy={deactivating}
                >
                  <p role="status" aria-live="polite">
                    {deactivating
                      ? "Desativando sua conta. Aguarde..."
                      : "Confirme sua identidade informando sua senha atual. Essa operação não poderá ser desfeita pela interface."}
                  </p>

                  <label htmlFor="deactivation-password">Senha atual</label>

                  <input
                    id="deactivation-password"
                    type="password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  {deactivationError && (
                    <p role="alert" className="profile-page__feedback--error">
                      {deactivationError}
                    </p>
                  )}

                  <div className="profile-page__actions">
                    <button
                      type="submit"
                      disabled={deactivating}
                      ref={deactivationButtonRef}
                    >
                      {deactivating
                        ? "Desativando..."
                        : "Confirmar desativação"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowDeactivation(false);
                        setCurrentPassword("");
                        setDeactivationError("");
                        deactivationButtonRef.current?.focus();
                      }}
                      disabled={deactivating}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}
            </section>
          </>
        ) : null}
      </main>

      <Footer />
    </>
  );
}

export default Profile;
