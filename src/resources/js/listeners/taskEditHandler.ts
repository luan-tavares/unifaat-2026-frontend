import tasksListRender from "../render/tasksListRender";
import { taskUpdateApi } from "../api/taskUpdateApi";
import type { TaskListItemElement } from "../types/dom";

export default function taskEditHandler(event: Event): void {
  const buttonElement = event.target as HTMLButtonElement;
  const liElement = buttonElement.closest("li") as TaskListItemElement | null;
  if (!liElement) return;

  const nameElement = liElement.querySelector("span");
  if (!nameElement) return;

  const inputElement = document.createElement("input");
  inputElement.type = "text";
  inputElement.classList.add("form-control", "flex-grow-1");
  inputElement.value = nameElement.innerText;

  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.classList.add("btn", "btn-primary", "btn-sm", "ms-2");
  saveButton.innerText = "Salvar";

  const save = async (): Promise<void> => {
    const name = inputElement.value.trim();
    if (!name) {
      alert("Digite um nome para a tarefa");
      return;
    }

    try {
      await taskUpdateApi(liElement.taskId, { name });
      await tasksListRender(liElement.userId);
    } catch (error) {
      alert("Erro ao editar tarefa");
      console.error(error);
    }
  };

  saveButton.addEventListener("click", () => void save());
  inputElement.addEventListener("keydown", (keyEvent) => {
    if (keyEvent.key !== "Enter") return;
    void save();
  });

  nameElement.replaceWith(inputElement);
  buttonElement.replaceWith(saveButton);
  inputElement.focus();
}
