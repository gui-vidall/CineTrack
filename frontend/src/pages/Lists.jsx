import { useEffect, useState } from "react";
import Header from "../components/layout/Header.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../contexts/useAuth.js";
import {
  getLists,
  createList,
  updateList,
  deleteList,
} from "../services/api.js";
import { Link } from "react-router-dom";
import "../styles/components/Lists.css";

function Lists() {
  const { token } = useAuth();
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLists() {
      try {
        setLoading(true);
        setError("");

        const response = await getLists(token);

        if (active) {
          setLists(response.listas);
        }
      } catch (err) {
        console.error("Erro ao carregar listas:", err);

        if (active) {
          setError("Não foi possível carregar suas listas. Tente novamente.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadLists();

    return () => {
      active = false;
    };
  }, [token]);

  async function handleCreateList(event) {
    event.preventDefault();

    if (!name.trim()) {
      setCreateError("Informe um nome para sua lista.");
      return;
    }

    try {
      setCreating(true);
      setCreateError("");
      setSuccessMessage("");

      const response = await createList(
        {
          nome: name.trim(),
          descricao: description.trim() || null,
        },
        token,
      );

      setLists((currentLists) => [response.lista, ...currentLists]);

      setName("");
      setDescription("");
      setSuccessMessage("Lista criada com sucesso!");
    } catch (err) {
      console.error("Erro ao criar lista:", err);

      setCreateError("Não foi possível criar a lista. Tente novamente.");
    } finally {
      setCreating(false);
    }
  }

  function handleStartEdit(list) {
    setEditingId(list.id);
    setEditName(list.nome);
    setEditDescription(list.descricao || "");
    setEditError("");
    setDeleteError("");
    setSuccessMessage("");
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditDescription("");
    setEditError("");
  }

  async function handleUpdateList(event, list) {
    event.preventDefault();

    if (!editName.trim()) {
      setEditError("Informe um nome para sua lista.");
      return;
    }

    try {
      setUpdating(true);
      setEditError("");

      await updateList(
        list.id,
        {
          nome: editName.trim(),
          descricao: editDescription.trim() || null,
        },
        token,
      );

      setLists((currentLists) =>
        currentLists.map((currentList) =>
          currentList.id === list.id
            ? {
                ...currentList,
                nome: editName.trim(),
                descricao: editDescription.trim() || null,
              }
            : currentList,
        ),
      );

      handleCancelEdit();
      setSuccessMessage("Lista atualizada com sucesso!");
    } catch (err) {
      console.error("Erro ao atualizar lista:", err);

      setEditError("Não foi possível atualizar a lista. Tente novamente.");
    } finally {
      setUpdating(false);
    }
  }

  async function handleDeleteList(list) {
    const confirmed = window.confirm(
      `Tem certeza de que deseja excluir a lista "${list.nome}"? Essa ação não poderá ser desfeita.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(list.id);
      setDeleteError("");
      setSuccessMessage("");

      await deleteList(list.id, token);

      setLists((currentLists) =>
        currentLists.filter((currentList) => currentList.id !== list.id),
      );

      setSuccessMessage("Lista excluída com sucesso!");
    } catch (err) {
      console.error("Erro ao excluir lista:", err);

      setDeleteError("Não foi possível excluir a lista. Tente novamente.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>

      <Header />

      <main id="main-content" tabIndex={-1} className="lists">
        <section className="lists__container">
          <div className="lists__header">
            <span className="lists__eyebrow">SUA COLEÇÃO PESSOAL</span>
            <h1 className="lists__title">Minhas listas.</h1>
            <p className="lists__description">
              Organize seus filmes e crie coleções de acordo com seu olhar
              cinematográfico.
            </p>
          </div>

          <form
            className="lists__form"
            onSubmit={handleCreateList}
            aria-busy={creating}
          >
            <h2 className="lists__form-title">Criar nova lista</h2>

            <div className="lists__field">
              <label htmlFor="list-name">Nome da lista</label>
              <input
                id="list-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Meus filmes favoritos"
                maxLength={100}
                required
              />
            </div>

            <div className="lists__field">
              <label htmlFor="list-description">Descrição (opcional)</label>
              <textarea
                id="list-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Conte um pouco sobre esta coleção..."
                rows={3}
              />
            </div>

            {createError && (
              <p className="lists__error" role="alert">
                {createError}
              </p>
            )}

            <button type="submit" disabled={creating}>
              {creating ? "Criando..." : "Criar lista"}
            </button>
          </form>

          {successMessage && (
            <p className="lists__success" role="status">
              {successMessage}
            </p>
          )}

          {deleteError && (
            <p className="lists__error" role="alert">
              {deleteError}
            </p>
          )}

          {loading && (
            <p className="lists__feedback" role="status">
              Carregando suas listas...
            </p>
          )}

          {error && (
            <p className="lists__error" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && lists.length === 0 && (
            <div className="lists__empty" role="status">
              <h2>Nenhuma lista por enquanto.</h2>
              <p>
                Suas coleções pessoais aparecerão aqui quando você criar sua
                primeira lista.
              </p>
            </div>
          )}

          {!loading && !error && lists.length > 0 && (
            <div className="lists__grid" aria-live="polite">
              {lists.map((list) => (
                <article className="lists__card" key={list.id}>
                  {editingId === list.id ? (
                    <form
                      onSubmit={(event) => handleUpdateList(event, list)}
                      aria-busy={updating}
                    >
                      <h2 className="lists__card-title">Editar lista</h2>

                      <div className="lists__field">
                        <label htmlFor={`edit-name-${list.id}`}>
                          Nome da lista
                        </label>
                        <input
                          id={`edit-name-${list.id}`}
                          type="text"
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          maxLength={100}
                          required
                        />
                      </div>

                      <div className="lists__field">
                        <label htmlFor={`edit-description-${list.id}`}>
                          Descrição
                        </label>
                        <textarea
                          id={`edit-description-${list.id}`}
                          value={editDescription}
                          onChange={(event) =>
                            setEditDescription(event.target.value)
                          }
                          rows={3}
                        />
                      </div>

                      {editError && (
                        <p className="lists__error" role="alert">
                          {editError}
                        </p>
                      )}

                      <div className="lists__actions">
                        <button type="submit" disabled={updating}>
                          {updating ? "Salvando..." : "Salvar alterações"}
                        </button>

                        <button
                          type="button"
                          className="lists__button-secondary"
                          onClick={handleCancelEdit}
                          disabled={updating}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <Link
                        to={`/listas/${list.id}`}
                        className="lists__card-link"
                      >
                        <h2 className="lists__card-title">{list.nome}</h2>
                      </Link>

                      <p className="lists__card-description">
                        {list.descricao || "Sem descrição."}
                      </p>

                      <span className="lists__card-count">
                        {list.total_filmes}{" "}
                        {list.total_filmes === 1 ? "filme" : "filmes"}
                      </span>

                      <div className="lists__actions">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(list)}
                          disabled={deletingId !== null}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          className="lists__button-delete"
                          onClick={() => handleDeleteList(list)}
                          disabled={deletingId !== null}
                        >
                          {deletingId === list.id ? "Excluindo..." : "Excluir"}
                        </button>
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Lists;
