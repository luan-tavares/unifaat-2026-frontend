import { userSearchApi } from "../api/userSearchApi";
import { taskCreateApi } from "../api/taskCreateApi";
import tasksListRender from "../render/tasksListRender";
import userSearchResultsRender, { userSearchMessageRender } from "../render/userSearchResultsRender";
import type { User, UserSearchField, UserSearchFilters } from "../types/api";

const SEARCH_PAGE = 1;
const SEARCH_LIMIT = 10;
const SEARCH_FIELDS: UserSearchField[] = ["name", "email", "job_title", "city", "state", "bio"];

export default function assignTaskModalListeners(idUser: number): void {
  const modal = document.querySelector<HTMLDivElement>("#assign-task-modal");
  const taskNameInput = document.querySelector<HTMLInputElement>("#assign-task-name");
  const searchFieldSelect = document.querySelector<HTMLSelectElement>("#assign-search-field");
  const searchValueInput = document.querySelector<HTMLInputElement>("#assign-search-value");
  const searchButton = document.querySelector<HTMLButtonElement>("#assign-search-btn");
  const resultsContainer = document.querySelector<HTMLDivElement>("#assign-search-results");
  const selectedContainer = document.querySelector<HTMLDivElement>("#assign-selected-user");
  const errorContainer = document.querySelector<HTMLDivElement>("#assign-task-error");
  const submitButton = document.querySelector<HTMLButtonElement>("#assign-task-submit");
  const cancelButton = document.querySelector<HTMLButtonElement>("#assign-task-cancel");
  const feedbackContainer = document.querySelector<HTMLDivElement>("#assign-task-feedback");

  if (
    !modal || !taskNameInput || !searchFieldSelect || !searchValueInput || !searchButton ||
    !resultsContainer || !selectedContainer || !errorContainer || !submitButton || !cancelButton ||
    !feedbackContainer
  ) {
    console.error("Modal de atribuir tarefa incompleto no tasks.html");
    return;
  }

  const state: { selectedUser: User | null; isSaving: boolean } = { selectedUser: null, isSaving: false };

  const showError = (message: string): void => {
    errorContainer.innerText = message;
    errorContainer.classList.remove("d-none");
  };

  const hideError = (): void => {
    errorContainer.innerText = "";
    errorContainer.classList.add("d-none");
  };

  const updateSubmitState = (): void => {
    const hasName = taskNameInput.value.trim() !== "";
    submitButton.disabled = state.isSaving || !hasName || state.selectedUser === null;
  };

  const renderSelectedUser = (): void => {
    const user = state.selectedUser;
    selectedContainer.classList.remove("alert-success");
    selectedContainer.classList.add("alert-secondary");
    selectedContainer.innerText = "Nenhum usuário escolhido.";

    if (!user) return;

    selectedContainer.classList.remove("alert-secondary");
    selectedContainer.classList.add("alert-success");
    selectedContainer.innerText = `Atribuir para: ${user.name} (${user.email})`;
  };

  const chooseUser = (user: User): void => {
    state.selectedUser = user;
    renderSelectedUser();
    updateSubmitState();
  };

  const resetModal = (): void => {
    state.selectedUser = null;
    state.isSaving = false;
    taskNameInput.value = "";
    searchValueInput.value = "";
    searchFieldSelect.value = "name";
    resultsContainer.innerHTML = "";
    submitButton.innerText = "Criar tarefa";
    hideError();
    renderSelectedUser();
    updateSubmitState();
  };

  const search = async (): Promise<void> => {
    hideError();
    const value = searchValueInput.value.trim();

    if (value === "") {
      userSearchMessageRender(resultsContainer, "Digite algo para buscar.", "text-warning");
      searchValueInput.focus();
      return;
    }

    const filters = buildFilters(searchFieldSelect.value, value);

    if (!filters) {
      userSearchMessageRender(resultsContainer, "Campo de busca inválido.", "text-danger");
      return;
    }

    searchButton.disabled = true;
    userSearchMessageRender(resultsContainer, "Buscando...");

    try {
      const result = await userSearchApi(filters, SEARCH_PAGE, SEARCH_LIMIT);
      userSearchResultsRender(resultsContainer, result, chooseUser);
    } catch (error) {
      console.error("Erro na busca de usuários:", error);
      userSearchMessageRender(resultsContainer, "Erro ao buscar usuários. Tente novamente.", "text-danger");
    } finally {
      searchButton.disabled = false;
    }
  };

  const createTask = async (): Promise<void> => {
    hideError();
    const name = taskNameInput.value.trim();
    const user = state.selectedUser;

    if (name === "") {
      showError("Digite o nome da tarefa.");
      return;
    }

    if (!user) {
      showError("Busque e escolha um usuário.");
      return;
    }

    state.isSaving = true;
    submitButton.innerText = "Criando...";
    updateSubmitState();

    try {
      await taskCreateApi(user.id, { name });
    } catch (error) {
      console.error("Erro ao criar tarefa:", error);
      state.isSaving = false;
      submitButton.innerText = "Criar tarefa";
      updateSubmitState();
      showError("Erro ao criar a tarefa. Tente novamente.");
      return;
    }

    cancelButton.click();
    feedbackContainer.className = "small text-success";
    feedbackContainer.innerText = `Tarefa criada para ${user.name}`;

    if (user.id === idUser) {
      await tasksListRender(idUser);
    }
  };

  searchButton.addEventListener("click", search);

  searchValueInput.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    search();
  });

  taskNameInput.addEventListener("input", updateSubmitState);
  submitButton.addEventListener("click", createTask);

  modal.addEventListener("hidden.bs.modal", resetModal);
  modal.addEventListener("show.bs.modal", () => {
    feedbackContainer.innerText = "";
  });

  resetModal();
}

function buildFilters(field: string, value: string): UserSearchFilters | null {
  const searchField = SEARCH_FIELDS.find((item) => item === field);

  if (!searchField) return null;

  return { [searchField]: value };
}
