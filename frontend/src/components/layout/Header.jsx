import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth.js";
import "../../styles/components/Header.css";

function Header() {
  const location = useLocation();

  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const menuOpen = menuOpenPath === location.pathname;
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);

  const { user, isAuthenticated, logout } = useAuth();

  const isAdmin = user?.perfil === "ADMIN";

  function toggleMenu() {
    setMenuOpenPath((currentPath) =>
      currentPath === location.pathname ? null : location.pathname,
    );
  }

  function closeMenu({ returnFocus = false } = {}) {
    setMenuOpenPath(null);

    if (returnFocus) {
      menuButtonRef.current?.focus();
    }
  }

  function handleLogout() {
    logout();
    closeMenu();
  }

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeMenu({ returnFocus: true });
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        closeMenu();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  return (
    <header className="header" ref={headerRef}>
      <Link
        className="header__logo"
        to="/"
        aria-label="CineTrack - Página inicial"
        onClick={closeMenu}
      >
        CineTrack
      </Link>

      <div
        className={`header__menu ${menuOpen ? "header__menu--open" : ""}`}
        id="mobile-navigation"
      >
        <nav className="header__nav" aria-label="Navegação principal">
          <Link className="header__link" to="/" onClick={closeMenu}>
            Início
          </Link>

          <Link className="header__link" to="/filmes" onClick={closeMenu}>
            Filmes
          </Link>

          {isAdmin && (
            <Link className="header__link" to="/admin" onClick={closeMenu}>
              Administração
            </Link>
          )}

          {isAuthenticated && (
            <>
              <Link className="header__link" to="/listas" onClick={closeMenu}>
                Minhas listas
              </Link>

              <Link
                className="header__link"
                to="/historico"
                onClick={closeMenu}
              >
                Histórico
              </Link>

              <Link
                className="header__link"
                to="/favoritos"
                onClick={closeMenu}
              >
                Favoritos
              </Link>
            </>
          )}
        </nav>

        <div className="header__actions">
          {isAuthenticated ? (
            <>
              <span className="header__user">Olá, {user.nome}</span>

              <button
                className="header__logout"
                type="button"
                onClick={handleLogout}
              >
                Sair
              </button>
            </>
          ) : (
            <>
              <Link className="header__login" to="/entrar" onClick={closeMenu}>
                Entrar
              </Link>

              <Link
                className="header__register"
                to="/cadastro"
                onClick={closeMenu}
              >
                Cadastrar
              </Link>
            </>
          )}
        </div>
      </div>

      <button
        ref={menuButtonRef}
        className={`header__menu-button ${menuOpen ? "header__menu-button--open" : ""}`}
        type="button"
        onClick={toggleMenu}
        aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
        aria-expanded={menuOpen}
        aria-controls="mobile-navigation"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>
    </header>
  );
}

export default Header;
