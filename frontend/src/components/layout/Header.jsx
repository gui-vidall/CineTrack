import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth.js";
import "../../styles/components/Header.css";

function Header() {
  const location = useLocation();

  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const menuOpen = menuOpenPath === location.pathname;
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);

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
        const focusIsInsideMenu = menuRef.current?.contains(
          document.activeElement,
        );

        closeMenu({ returnFocus: focusIsInsideMenu });
      }
    }

    document.addEventListener("click", handleClickOutside);

    return () => {
      document.removeEventListener("click", handleClickOutside);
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
        ref={menuRef}
      >
        <nav className="header__nav" aria-label="Navegação principal">
          <NavLink className="header__link" to="/" end onClick={closeMenu}>
            Início
          </NavLink>

          <NavLink className="header__link" to="/filmes" onClick={closeMenu}>
            Filmes
          </NavLink>

          {isAdmin && (
            <NavLink className="header__link" to="/admin" onClick={closeMenu}>
              Administração
            </NavLink>
          )}

          {isAuthenticated && (
            <>
              <NavLink
                className="header__link"
                to="/listas"
                onClick={closeMenu}
              >
                Minhas listas
              </NavLink>

              <NavLink
                className="header__link"
                to="/historico"
                onClick={closeMenu}
              >
                Histórico
              </NavLink>

              <NavLink
                className="header__link"
                to="/favoritos"
                onClick={closeMenu}
              >
                Favoritos
              </NavLink>
            </>
          )}
        </nav>

        <div className="header__actions">
          {isAuthenticated ? (
            <>
              <Link
                className="header__user"
                to="/perfil"
                onClick={closeMenu}
                aria-label={`Acessar perfil de ${user.nome}`}
              >
                Olá, {user.nome}
              </Link>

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
