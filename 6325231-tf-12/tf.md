Nome: Andreyh Rodrigues de Souza
RA: 6325231
GitHub: https://github.com/Andreyh117

Tool: buscar_mensagens

Por que no Service: a Tool é só um entrypoint (como Controller, Event, Job e Command): ela valida a entrada com o `zod` e delega. A consulta (`Op.iLike` na tabela `messages`, ordenada por `date DESC`) fica no `MessageSearchService` porque outros entrypoints podem precisar dela: um `GET /api/mensagens/busca` num Controller (com cache, igual ao `ReportController`), um Command de terminal ou um Event do websocket para busca no chat. Com a consulta no Service, existe um único lugar para corrigir/otimizar (índice, limite, formato `autor`/`mensagem`/`horario`), e a Tool continua sem SQL.

Por que o servidor não tem IA: o servidor MCP é passivo; ele só responde `tools/list` (nome, description e schema de cada Tool) e `tools/call` (executa o `handle` com os argumentos recebidos). Quem lê a pergunta do usuário, lê as descriptions e decide qual Tool chamar e com quais argumentos é o agente no harness (Claude Code, Cursor...), que tem o modelo. Por isso a `description` é o prompt da Tool: é o único texto que a IA vê. E por isso o mesmo `nodemcp` serve a qualquer harness/modelo, sem chave de API e sem custo de IA no servidor.

## A description decide

- **Vaga:** `Busca mensagens.`
- **Completa:** a `DESCRIPTION` de `src/app/Tools/BuscarMensagensTool.js` (o que faz, quando usar com palavras-chave, o que retorna, o que não faz e os argumentos).

Harness: Claude Code, conectado com `claude mcp add --transport http unifaat http://localhost:3003/mcp`. Para cada versão troquei a `description` no código e reiniciei o `nodemcp` (`docker compose restart nodemcp-container`); conferi no `tools/list` que a description servida era a esperada. Nenhuma pergunta cita o nome da Tool.

| Pergunta | Description vaga | Description completa |
| -------- | ---------------- | -------------------- |
| alguém comentou sobre redis? (deveria: `buscar_mensagens`) | `buscar_mensagens` ✅ | `buscar_mensagens` ✅ |
| procura o que falaram de prova (deveria: `buscar_mensagens`) | `buscar_mensagens` + `ultimas_mensagens` ⚠️ (chamou uma Tool a mais) | `buscar_mensagens` ✅ |
| o pessoal do chat disse alguma coisa sobre docker? (deveria: `buscar_mensagens`) | `buscar_mensagens` ✅ | `buscar_mensagens` ✅ |
| o que a turma mandou por último no chat? (deveria: `ultimas_mensagens`) | `ultimas_mensagens` ✅ | `ultimas_mensagens` ✅ |
| qual a capital da França? (deveria: nenhuma) | nenhuma ✅ | nenhuma ✅ |

Conclusão: com a description vaga a IA acertou quase tudo porque o **nome** `buscar_mensagens` já ajuda muito e as outras Tools têm descriptions boas (por eliminação ela sabe que `ultimas_mensagens` não filtra por assunto). Mas em "procura o que falaram de prova" ela ficou insegura e chamou também a `ultimas_mensagens`, gastando uma chamada a mais: "Busca mensagens." não diz que a busca é por palavra dentro do texto nem o que devolve. Com a completa (o que faz, quando usar com palavras-chave como "falou", "comentou", "procura", o que retorna e o que **não** faz, apontando para `ultimas_mensagens`), ela escolheu uma única Tool certa nas 5 perguntas.

## Prints

- `tools-list.png`: o Claude Code conectado ao `unifaat` listando as 6 Tools (as 5 da aula + `buscar_mensagens`)
- `buscar-mensagens.png`: a pergunta "alguém comentou sobre docker no chat da turma?" respondida com a chamada `buscar_mensagens({"termo": "docker"})` visível
