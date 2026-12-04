import type { PaginatedResponse, User } from "../types/api";

export default function userSearchResultsRender(
  container: HTMLElement,
  result: PaginatedResponse<User>,
  onChoose: (user: User) => void
): void {
  container.innerHTML = "";

  if (result.data.length === 0) {
    container.append(messageElement("Nenhum usuário encontrado", "text-muted"));
    return;
  }

  const plural = result.total === 1 ? "usuário encontrado" : "usuários encontrados";
  container.append(messageElement(`${result.total} ${plural}`, "fw-semibold"));

  const ulElement = document.createElement("ul");
  ulElement.classList.add("list-group");

  result.data.forEach((user) => {
    ulElement.append(userItemElement(user, onChoose));
  });

  container.append(ulElement);
}

export function userSearchMessageRender(container: HTMLElement, text: string, className = "text-muted"): void {
  container.innerHTML = "";
  container.append(messageElement(text, className));
}

function messageElement(text: string, className: string): HTMLParagraphElement {
  const pElement = document.createElement("p");
  pElement.classList.add("mb-2", "small", className);
  pElement.innerText = text;
  return pElement;
}

function userItemElement(user: User, onChoose: (user: User) => void): HTMLLIElement {
  const liElement = document.createElement("li");
  liElement.classList.add("list-group-item", "d-flex", "justify-content-between", "align-items-center", "gap-3");

  const infoElement = document.createElement("div");

  const nameElement = document.createElement("div");
  nameElement.classList.add("fw-semibold");
  nameElement.innerText = user.name;

  const emailElement = document.createElement("div");
  emailElement.classList.add("small");
  emailElement.innerText = user.email;

  const detailsElement = document.createElement("div");
  detailsElement.classList.add("small", "text-muted");
  detailsElement.innerText = `${user.job_title ?? "Sem cargo"} · ${locationText(user)}`;

  infoElement.append(nameElement, emailElement, detailsElement);

  const chooseButton = document.createElement("button");
  chooseButton.type = "button";
  chooseButton.classList.add("btn", "btn-sm", "btn-outline-primary");
  chooseButton.innerText = "Escolher";
  chooseButton.addEventListener("click", () => onChoose(user));

  liElement.append(infoElement, chooseButton);
  return liElement;
}

function locationText(user: User): string {
  const parts = [user.city, user.state].filter((part): part is string => Boolean(part));

  if (parts.length === 0) return "Sem cidade";

  return parts.join("/");
}
