const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

if (!API_URL) {
  throw new Error("A variável de ambiente VITE_API_URL não foi configurada.");
}

// Erro personalizado para preservar informações da resposta HTTP
class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// Função centralizada para requisições HTTP
async function apiFetch(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  // Respostas sem conteúdo
  if (response.status === 204) {
    return null;
  }

  // Lê o corpo uma única vez e tenta interpretar como JSON
  const responseText = await response.text();

  let responseData = null;

  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = responseText;
    }
  }

  // Tratamento de erros HTTP
  if (!response.ok) {
    const message =
      typeof responseData === "object" &&
      responseData !== null &&
      typeof responseData.message === "string"
        ? responseData.message
        : "Ocorreu um erro na comunicação com o servidor.";

    throw new ApiError(message, response.status, responseData);
  }

  return responseData;
}

// Serviços de filmes
export function getMovies() {
  return apiFetch("/filmes");
}

export function getMovieRanking() {
  return apiFetch("/filmes/ranking");
}

export function getGenres() {
  return apiFetch("/generos");
}

export function getMovieById(id) {
  return apiFetch(`/filmes/${id}`);
}

export function registerUser(userData) {
  return apiFetch("/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });
}

export function loginUser(credentials) {
  return apiFetch("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });
}

export function getCurrentUser(token) {
  return apiFetch("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function getLists(token) {
  return apiFetch("/listas", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function createList(listData, token) {
  return apiFetch("/listas", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(listData),
  });
}

export function updateList(id, listData, token) {
  return apiFetch(`/listas/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(listData),
  });
}

export function deleteList(id, token) {
  return apiFetch(`/listas/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function getListMovies(listId, token) {
  return apiFetch(`/listas/${listId}/filmes`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function addMovieToList(listId, movieId, token) {
  return apiFetch(`/listas/${listId}/filmes`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      filme_id: movieId,
    }),
  });
}

export function removeMovieFromList(listId, movieId, token) {
  return apiFetch(`/listas/${listId}/filmes/${movieId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Consultar avaliações públicas de um filme
export function getMovieReviews(filmeId) {
  return apiFetch(`/avaliacoes/filme/${filmeId}`);
}

// Consultar avaliações do usuário autenticado
export function getMyRatings(token) {
  return apiFetch("/avaliacoes/minhas", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Registrar ou atualizar uma avaliação
export function submitMovieRating(ratingData, token) {
  return apiFetch("/avaliacoes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(ratingData),
  });
}

// Serviços de histórico
export function getHistory(token) {
  return apiFetch("/historico", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function addToHistory(filmeId, token) {
  return apiFetch("/historico", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      filme_id: Number(filmeId),
    }),
  });
}

export function removeFromHistory(filmeId, token) {
  return apiFetch(`/historico/${filmeId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Consultar favoritos do usuário autenticado
export function getFavorites(token) {
  return apiFetch("/favoritos", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Adicionar filme aos favoritos
export function addFavorite(filmeId, token) {
  return apiFetch("/favoritos", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      filme_id: Number(filmeId),
    }),
  });
}

// Remover filme dos favoritos
export function removeFavorite(filmeId, token) {
  return apiFetch(`/favoritos/${filmeId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function getProfile(token) {
  return apiFetch("/perfil", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function getProfileStats(token) {
  return apiFetch("/perfil/estatisticas", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function updateProfile(profileData, token) {
  return apiFetch("/perfil", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(profileData),
  });
}

export function deactivateAccount(senhaAtual, token) {
  return apiFetch("/perfil", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      senha_atual: senhaAtual,
    }),
  });
}

export async function requestPasswordReset(email) {
  return apiFetch("/recuperacao/solicitar", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(data) {
  return apiFetch("/recuperacao/redefinir", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

// Serviços administrativos

// Consultar todos os filmes do catálogo (ativos e inativos)
export function getAdminMovies(token) {
  return apiFetch("/admin/filmes", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Consultar diretores
export function getAdminDirectors(token) {
  return apiFetch("/admin/diretores", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Consultar gêneros
export function getAdminGenres(token) {
  return apiFetch("/admin/generos", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Cadastrar filme no catálogo
export function createAdminMovie(movieData, token) {
  return apiFetch("/admin/filmes", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(movieData),
  });
}

// Atualizar filme do catálogo
export function updateAdminMovie(id, movieData, token) {
  return apiFetch(`/admin/filmes/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(movieData),
  });
}

// Alterar status de um filme
export function updateAdminMovieStatus(id, ativo, token) {
  return apiFetch(`/admin/filmes/${id}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ativo }),
  });
}

export function createAdminDirector(directorData, token) {
  return apiFetch("/admin/diretores", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(directorData),
  });
}

// Atualizar diretor
export function updateAdminDirector(id, directorData, token) {
  return apiFetch(`/admin/diretores/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(directorData),
  });
}

// Alterar status de um diretor
export function updateAdminDirectorStatus(id, ativo, token) {
  return apiFetch(`/admin/diretores/${id}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ativo }),
  });
}

// Cadastrar gênero
export function createAdminGenre(genreData, token) {
  return apiFetch("/admin/generos", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(genreData),
  });
}

// Atualizar gênero
export function updateAdminGenre(id, genreData, token) {
  return apiFetch(`/admin/generos/${id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(genreData),
  });
}

// Alterar status do gênero
export function updateAdminGenreStatus(id, ativo, token) {
  return apiFetch(`/admin/generos/${id}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ativo }),
  });
}
