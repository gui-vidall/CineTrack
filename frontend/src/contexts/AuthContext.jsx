import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContextDefinition.js";
import { loginUser, getCurrentUser } from "../services/api.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser);
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem("token");
  });

  const [loading, setLoading] = useState(true);

  // Verifica se a sessão armazenada ainda é válida
  useEffect(() => {
    let active = true;

    async function validateSession() {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser(token);

        if (active) {
          setUser(response.usuario);
          localStorage.setItem("user", JSON.stringify(response.usuario));
        }
      } catch (error) {
        if (active && error.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");

          setToken(null);
          setUser(null);
        } else if (active) {
          console.error("Não foi possível validar a sessão:", error);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    validateSession();

    return () => {
      active = false;
    };
  }, [token]);

  // Realiza o login
  async function login(credentials) {
    const response = await loginUser(credentials);

    localStorage.setItem("token", response.token);
    localStorage.setItem("user", JSON.stringify(response.usuario));

    setToken(response.token);
    setUser(response.usuario);

    return response;
  }

  // Encerra a sessão
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
  }

  function updateUser(updatedUser) {
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  }

  const isAuthenticated = Boolean(token && user);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        loading,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
