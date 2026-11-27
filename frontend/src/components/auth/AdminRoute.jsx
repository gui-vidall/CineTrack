import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth.js";

function AdminRoute() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <main>
        <p>Verificando permissões administrativas...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/entrar" replace />;
  }

  if (user.perfil !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default AdminRoute;
