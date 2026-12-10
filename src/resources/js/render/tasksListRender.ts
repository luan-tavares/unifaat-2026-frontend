import taskRender from "./taskRender";
import { tasksListApi } from "../api/tasksListApi";

export default async function tasksListRender(idUser: number, page = 1): Promise<void> {
  const container = document.querySelector("#tasks-container");

  if (!container) return;

  container.innerHTML = "";

  const ulElement = document.createElement("ul");
  ulElement.id = "tasks-list";
  ulElement.classList.add("list-group");

  container.append(ulElement);

  let listApi: Awaited<ReturnType<typeof tasksListApi>>;
  try {
    listApi = await tasksListApi({ page, limit: 10 });
  } catch (error) {
    const errorElement = document.createElement("li");
    errorElement.classList.add("list-group-item", "text-danger", "text-center");
    errorElement.innerText = "Erro ao carregar tarefas";
    ulElement.append(errorElement);
    console.error(error);
    return;
  }

  ulElement.innerHTML = "";

  if (listApi.data.length === 0) {
    const emptyElement = document.createElement("li");
    emptyElement.classList.add("list-group-item", "text-center", "text-muted");
    emptyElement.innerText = "Nenhuma tarefa encontrada. Crie uma nova!";
    ulElement.append(emptyElement);
    return;
  }

  listApi.data.forEach((task) => {
    const liElement = taskRender(task, idUser);
    ulElement.append(liElement);
  });

  const controls = document.createElement("div");
  controls.classList.add("d-flex", "justify-content-between", "mt-3");

  const previousButton = document.createElement("button");
  previousButton.type = "button";
  previousButton.classList.add("btn", "btn-outline-primary");
  previousButton.innerText = "Anterior";
  previousButton.disabled = page <= 1;
  previousButton.addEventListener("click", () => {
    void tasksListRender(idUser, page - 1);
  });

  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.classList.add("btn", "btn-outline-primary");
  nextButton.innerText = "Próxima";
  nextButton.disabled = page * listApi.limit >= listApi.total;
  nextButton.addEventListener("click", () => {
    void tasksListRender(idUser, page + 1);
  });

  controls.append(previousButton, nextButton);
  container.append(controls);
}
