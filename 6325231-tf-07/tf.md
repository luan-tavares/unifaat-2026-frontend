Nome: Andreyh Rodrigues de Souza
RA: 6325231
GitHub: https://github.com/Andreyh117

TF-07: atribuir tarefa a um usuário buscando pelo Elasticsearch, na tela de tarefas.

- `src/resources/tasks.html`: botão "Atribuir tarefa" e o modal com o campo de busca, a lista de resultados e o nome da tarefa.
- `src/resources/js/types/api.ts`: tipo `User` e uso do `PaginatedResponse<T>` para a resposta da busca.
- `src/resources/js/api/userSearchApi.ts`: `searchUsers(term)` chamando a API de busca de usuários, tipada como `Promise<PaginatedResponse<User>>`.
- `src/resources/js/render/userSearchResultsRender.ts`: desenha a lista de usuários encontrados (e a mensagem de "nenhum usuário").
- `src/resources/js/listeners/assignTaskModalListeners.ts`: busca ao enviar o formulário do modal, escolha do usuário na lista e criação da tarefa para ele (com validação de nome e de usuário escolhido); ao terminar mostra "Tarefa criada para ...", fecha o modal, limpa os campos e recarrega a lista se a tarefa for do próprio usuário logado.
- `src/resources/js/pages/tasks.ts`: registra os listeners do modal na página.

O backend não foi alterado (a busca e a criação de tarefa já estavam prontas).
