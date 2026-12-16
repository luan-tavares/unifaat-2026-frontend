import axios from "axios";
import { userSearchApi } from "../api/userSearchApi";
import { taskCreateApi } from "../api/taskCreateApi";
import userSearchResultsRender from "../render/userSearchResultsRender";
import tasksListRender from "../render/tasksListRender";
import type { User, UserSearchField, UserSearchFilters } from "../types/api";

const SEARCH_PAGE = 1;
const SEARCH_LIMIT = 10;
const VALID_FIELDS: readonly UserSearchField[] = [
  "name", "email", "job_title", "city", "state", "bio",
];

function parseSearchField(value: string): UserSearchField {
  const found = VALID_FIELDS.find((field) => field === value);
  return found ?? "name";
}

function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const apiMessage = err.response?.data?.error;
    if (typeof apiMessage === "string" && apiMessage.trim()) return apiMessage;
  }
  return fallback;
}

export default function assignTaskModalListeners(loggedUserId: number): void {
  const modalEl = document.querySelector<HTMLElement>("#assign-task-modal");
  const taskNameInput = document.querySelector<HTMLInputElement>("#assign-task-name");
  const searchFieldSelect = document.querySelector<HTMLSelectElement>("#assign-search-field");
  const searchValueInput = document.querySelector<HTMLInputElement>("#assign-search-value");
  const searchBtn = document.querySelector<HTMLButtonElement>("#assign-search-btn");
  const resultsContainer = document.querySelector<HTMLElement>("#assign-search-results");
  const selectedUserEl = document.querySelector<HTMLElement>("#assign-selected-user");
  const submitBtn = document.querySelector<HTMLButtonElement>("#assign-task-submit");
  const cancelBtn = document.querySelector<HTMLButtonElement>("#assign-modal-cancel");
  const modalFeedbackEl = document.querySelector<HTMLElement>("#assign-modal-feedback");
  const pageFeedbackEl = document.querySelector<HTMLElement>("#assign-task-feedback");

  if (
    !modalEl || !taskNameInput || !searchFieldSelect || !searchValueInput ||
    !searchBtn || !resultsContainer || !selectedUserEl || !submitBtn ||
    !cancelBtn || !modalFeedbackEl || !pageFeedbackEl
  ) {
    return;
  }

  const state: { selectedUser: User | null } = { selectedUser: null };

  const updateSubmitState = (): void => {
    const isTaskNameValid = taskNameInput.value.trim().length > 0;
    const isUserSelected = state.selectedUser !== null;
    submitBtn.disabled = !(isTaskNameValid && isUserSelected);
  };

  const setModalError = (message: string | null): void => {
    if (!message) {
      modalFeedbackEl.textContent = "";
      modalFeedbackEl.classList.add("d-none");
      return;
    }
    modalFeedbackEl.textContent = message;
    modalFeedbackEl.classList.remove("d-none");
  };

  const showPageFeedback = (message: string): void => {
    pageFeedbackEl.textContent = message;
    pageFeedbackEl.classList.remove("d-none");
  };

  const handleSelectUser = (user: User): void => {
    state.selectedUser = user;
    selectedUserEl.textContent = `Atribuir para: ${user.name} (${user.email})`;
    selectedUserEl.classList.remove("d-none");
    setModalError(null);
    updateSubmitState();
  };

  const resetModal = (): void => {
    state.selectedUser = null;
    taskNameInput.value = "";
    searchValueInput.value = "";
    resultsContainer.innerHTML = "";
    selectedUserEl.textContent = "";
    selectedUserEl.classList.add("d-none");
    setModalError(null);
    updateSubmitState();
  };

  const handleSearch = async (): Promise<void> => {
    setModalError(null);
    const value = searchValueInput.value.trim();
    if (!value) {
      setModalError("Digite algo para buscar um usuário.");
      return;
    }

    const field = parseSearchField(searchFieldSelect.value);
    const filters: UserSearchFilters = { [field]: value };
    searchBtn.disabled = true;

    try {
      const response = await userSearchApi(filters, SEARCH_PAGE, SEARCH_LIMIT);
      userSearchResultsRender(resultsContainer, response, handleSelectUser);
    } catch (error: unknown) {
      setModalError(getApiErrorMessage(error, "Erro ao buscar usuários."));
    } finally {
      searchBtn.disabled = false;
    }
  };

  const handleSubmit = async (): Promise<void> => {
    setModalError(null);
    const name = taskNameInput.value.trim();
    const targetUser = state.selectedUser;
    if (!name || !targetUser) {
      setModalError("Preencha o nome da tarefa e escolha um usuário.");
      return;
    }

    submitBtn.disabled = true;
    try {
      await taskCreateApi(targetUser.id, { name });
      cancelBtn.click();
      resetModal();
      showPageFeedback(`Tarefa criada para ${targetUser.name}`);
      if (targetUser.id === loggedUserId) {
        await tasksListRender(loggedUserId);
      }
    } catch (error: unknown) {
      setModalError(getApiErrorMessage(error, "Erro ao criar tarefa."));
      updateSubmitState();
    }
  };

  taskNameInput.addEventListener("input", updateSubmitState);
  searchBtn.addEventListener("click", handleSearch);
  searchValueInput.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void handleSearch();
  });
  submitBtn.addEventListener("click", handleSubmit);
  modalEl.addEventListener("hidden.bs.modal", resetModal);
}
