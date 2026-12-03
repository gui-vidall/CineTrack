import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Movies from "./pages/Movies.jsx";
import MovieDetails from "./pages/MovieDetails.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Lists from "./pages/Lists.jsx";
import ListDetails from "./pages/ListDetails.jsx";
import History from "./pages/History.jsx";
import Favorites from "./pages/Favorites.jsx";
import Profile from "./pages/Profile.jsx";
import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import RecoverPassword from "./pages/RecoverPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Admin from "./pages/Admin.jsx";
import AdminRoute from "./components/auth/AdminRoute.jsx";
import NotFound from "./pages/NotFound.jsx";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/filmes" element={<Movies />} />
      <Route path="/filmes/:id" element={<MovieDetails />} />
      <Route path="/entrar" element={<Login />} />
      <Route path="/cadastro" element={<Register />} />
      <Route path="/recuperar-senha" element={<RecoverPassword />} />
      <Route path="/redefinir-senha" element={<ResetPassword />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/listas" element={<Lists />} />
        <Route path="/listas/:id" element={<ListDetails />} />
        <Route path="/historico" element={<History />} />
        <Route path="/favoritos" element={<Favorites />} />
        <Route path="/perfil" element={<Profile />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<Admin />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
