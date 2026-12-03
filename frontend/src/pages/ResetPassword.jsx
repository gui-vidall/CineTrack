import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { resetPassword } from "../services/api.js";
import "../styles/components/Login.css";

function ResetPassword() {
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    try {
      setLoading(true);

      const response = await resetPassword({
        token,
        nova_senha: password,
        confirmar_senha: confirmPassword,
      });

      setSuccess(response.message);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error("Erro ao redefinir senha:", err);
      setError(
        "Não foi possível redefinir sua senha. Verifique se o link ainda é válido e tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="login">
        <section className="login__container">
          <span className="login__eyebrow">RECUPERAÇÃO DE ACESSO</span>

          <h1 className="login__title">Nova senha.</h1>

          <p className="login__description">
            Escolha uma nova senha para acessar sua conta CineTrack.
          </p>

          {!token ? (
            <>
              <p
                className="login__error"
                role="alert"
                aria-live="assertive"
                aria-atomic="true"
              >
                Link de recuperação inválido ou incompleto.
              </p>

              <p className="login__register">
                <Link to="/recuperar-senha">Solicitar novo link</Link>
              </p>
            </>
          ) : (
            <form
              className="login__form"
              onSubmit={handleSubmit}
              aria-busy={loading}
            >
              <div className="login__field">
                <label htmlFor="new-password">Nova senha</label>

                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Mínimo de 8 caracteres"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                    setSuccess("");
                  }}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>

              <div className="login__field">
                <label htmlFor="confirm-password">Confirmar nova senha</label>

                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Digite novamente sua senha"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setError("");
                    setSuccess("");
                  }}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>

              {error && (
                <p
                  className="login__error"
                  role="alert"
                  aria-live="assertive"
                  aria-atomic="true"
                >
                  {error}
                </p>
              )}

              {success && (
                <p
                  className="register__success"
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {success}
                </p>
              )}

              <button
                type="submit"
                className="login__submit"
                disabled={loading || Boolean(success)}
              >
                {loading ? "Salvando..." : "Redefinir senha"}
              </button>

              {success && (
                <p className="login__register">
                  <Link to="/entrar">Ir para o login</Link>
                </p>
              )}
            </form>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default ResetPassword;
