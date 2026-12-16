import type { User, UsersSearchResponse } from "../types/api";

function formatLocation(city: string | null, state: string | null): string {
  if (city && state) return `${city}/${state}`;
  if (city) return city;
  if (state) return state;
  return "Localização não informada";
}

export default function userSearchResultsRender(
  container: HTMLElement,
  response: UsersSearchResponse,
  onSelect: (user: User) => void
): void {
  container.innerHTML = "";

  if (response.data.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "text-muted small mb-0";
    emptyMessage.textContent = "Nenhum usuário encontrado";
    container.append(emptyMessage);
    return;
  }

  const totalText = response.total === 1
    ? "1 usuário encontrado"
    : `${response.total} usuários encontrados`;

  const summary = document.createElement("p");
  summary.className = "small text-muted mb-1";
  summary.textContent = totalText;

  const list = document.createElement("ul");
  list.className = "list-group";

  response.data.forEach((user) => {
    const item = document.createElement("li");
    item.className = "list-group-item d-flex justify-content-between align-items-center gap-3";

    const info = document.createElement("div");
    const nameEl = document.createElement("div");
    nameEl.className = "fw-semibold";
    nameEl.textContent = user.name;

    const detailsEl = document.createElement("div");
    detailsEl.className = "small text-muted";
    const jobTitle = user.job_title ?? "Sem cargo";
    const location = formatLocation(user.city, user.state);
    detailsEl.textContent = `${user.email} · ${jobTitle} · ${location}`;

    const chooseBtn = document.createElement("button");
    chooseBtn.type = "button";
    chooseBtn.className = "btn btn-sm btn-outline-primary flex-shrink-0";
    chooseBtn.textContent = "Escolher";
    chooseBtn.addEventListener("click", () => onSelect(user));

    info.append(nameEl, detailsEl);
    item.append(info, chooseBtn);
    list.append(item);
  });

  container.append(summary, list);
}
