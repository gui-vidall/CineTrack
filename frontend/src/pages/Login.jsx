import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../contexts/useAuth.js";
import "../styles/components/Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const destination = location.state?.from?.pathname || "/";
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      setLoading(true);

      await login({
        email: email.trim(),
        senha: password,
      });

      navigate(destination, { replace: true });
    } catch (err) {
      console.error("Erro ao realizar login:", err);
      setError(
        "Não foi possível realizar o login. Verifique seu e-mail e senha e tente novamente.",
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
          <span className="login__eyebrow">BEM-VINDO DE VOLTA</span>

          <h1 className="login__title">Entre na sua conta.</h1>

          <p className="login__description">
            Continue registrando suas experiências cinematográficas.
          </p>

          <form
            className="login__form"
            onSubmit={handleSubmit}
            aria-busy={loading}
          >
            <div className="login__field">
              <label htmlFor="email">E-mail</label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="Digite seu e-mail"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                required
              />
            </div>

            <div className="login__field">
              <label htmlFor="password">Senha</label>
              <input
                type="password"
                id="password"
                name="password"
                placeholder="Digite sua senha"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                required
              />
            </div>

            <Link to="/recuperar-senha" className="login__forgot-password">
              Esqueceu sua senha?
            </Link>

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
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <p className="login__register">
            Ainda não tem uma conta? <Link to="/cadastro">Cadastre-se</Link>
          </p>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Login;
