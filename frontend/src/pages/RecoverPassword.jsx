import { useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { requestPasswordReset } from "../services/api.js";
import "../styles/components/Login.css";

function RecoverPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setLoading(true);
      setMessage("");
      setError("");

      const response = await requestPasswordReset(email.trim());

      setMessage(response.message);
      setEmail("");
    } catch (err) {
      console.error("Erro ao solicitar recuperação de senha:", err);
      setError(
        "Não foi possível processar sua solicitação. Verifique seu e-mail e tente novamente.",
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

          <h1 className="login__title">Recuperar senha.</h1>

          <p className="login__description">
            Informe o e-mail associado à sua conta. Enviaremos instruções para
            redefinir sua senha.
          </p>

          <form
            className="login__form"
            onSubmit={handleSubmit}
            aria-busy={loading}
          >
            <div className="login__field">
              <label htmlFor="recover-email">E-mail</label>

              <input
                type="email"
                id="recover-email"
                name="email"
                placeholder="Digite seu e-mail"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setMessage("");
                }}
                required
              />
            </div>

            {message && (
              <p
                className="register__success"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                {message}
              </p>
            )}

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

            <button type="submit" className="login__submit" disabled={loading}>
              {loading ? "Enviando..." : "Enviar instruções"}
            </button>
          </form>

          <p className="login__register">
            Lembrou sua senha? <Link to="/entrar">Voltar ao login</Link>
          </p>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default RecoverPassword;
