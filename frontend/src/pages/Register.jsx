import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { Link } from "react-router-dom";
import { useState } from "react";
import { registerUser } from "../services/api.js";
import "../styles/components/Register.css";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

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

      const userData = {
        nome: name.trim(),
        email: email.trim(),
        senha: password,
      };

      const response = await registerUser(userData);

      setSuccess(response.message);

      // Limpa os campos após o cadastro
      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error("Erro ao realizar cadastro:", err);
      setError(
        "Não foi possível realizar o cadastro. Verifique os dados informados e tente novamente.",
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

      <main id="main-content" tabIndex={-1} className="register">
        <section className="register__container">
          <div className="register__header">
            <span className="register__eyebrow">JUNTE-SE AO CINETRACK</span>

            <h1 className="register__title">Crie sua conta.</h1>

            <p className="register__description">
              Comece a registrar suas experiências cinematográficas.
            </p>
          </div>

          <form
            className="register__form"
            onSubmit={handleSubmit}
            aria-busy={loading}
          >
            <div className="register__field">
              <label htmlFor="register-name">Nome</label>

              <input
                type="text"
                id="register-name"
                name="name"
                placeholder="Digite seu nome"
                autoComplete="name"
                maxLength={100}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                required
              />
            </div>

            <div className="register__field">
              <label htmlFor="register-email">E-mail</label>

              <input
                type="email"
                id="register-email"
                name="email"
                placeholder="Digite seu e-mail"
                autoComplete="email"
                maxLength={255}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                required
              />
            </div>

            <div className="register__field">
              <label htmlFor="register-password">Senha</label>

              <input
                type="password"
                id="register-password"
                name="password"
                placeholder="Crie uma senha"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                required
              />

              <p className="register__hint">
                A senha deve conter pelo menos 8 caracteres.
              </p>
            </div>

            <div className="register__field">
              <label htmlFor="register-confirm-password">Confirmar senha</label>

              <input
                type="password"
                id="register-confirm-password"
                name="confirmPassword"
                placeholder="Digite sua senha novamente"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                required
              />
            </div>

            {error && (
              <p
                className="register__error"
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
              className="register__button"
              type="submit"
              disabled={loading}
            >
              {loading ? "Criando conta..." : "Criar conta"}
            </button>
          </form>

          <p className="register__login">
            Já possui uma conta? <Link to="/entrar">Entrar</Link>
          </p>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Register;
