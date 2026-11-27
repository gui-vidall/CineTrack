export function authorizeAdmin(req, res, next) {
  // Verifica se existe um usuário autenticado
  if (!req.user) {
    return res.status(401).json({
      message: "Autenticação necessária.",
    });
  }

  // Verifica se o usuário possui perfil administrativo
  if (req.user.perfil !== "ADMIN") {
    return res.status(403).json({
      message: "Acesso restrito a administradores.",
    });
  }

  // Permissão concedida
  next();
}
