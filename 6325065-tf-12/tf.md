Nome: Matheus de Paula
RA: 6325065
GitHub: https://github.com/mtmaciel1

Tool: buscar_mensagens

Por que no Service: a Tool é só mais uma porta de entrada, como o Controller, o Event, o Job e o Command. A regra de negócio ("procurar mensagens por palavra, sem diferenciar maiúsculas, da mais nova para a mais antiga") tem que existir em um lugar só. Com a consulta no `MessageSearchService`, um Controller HTTP (por exemplo um `GET /api/mensagens/busca`, no mesmo desenho do `ReportController`, que usa o `ChatReportService` igual à Tool `ranking_do_chat`), um Command ou outro Job reaproveitam exatamente a mesma consulta, sem copiar o SQL. A Tool fica responsável só pelo que é do MCP: o schema `zod` com `.describe()` e a `description` que a IA lê. Também fica mais fácil de testar e de trocar o banco sem mexer na Tool.

Por que o servidor não tem IA: o servidor MCP é passivo. Ele só responde a duas perguntas do protocolo: `tools/list` (quais Tools existem, com nome, `description` e schema) e `tools/call` (executa uma Tool com os argumentos recebidos e devolve o resultado). Quem tem a LLM é o agente/harness (Claude Code, Cursor...): ele lê as `description`s, decide se alguma Tool serve para a pergunta, escolhe os argumentos, faz o `tools/call` e escreve a resposta com o resultado. Por isso o servidor não gasta token, não precisa de chave de provedor e funciona com qualquer agente; e por isso a `description` é o "prompt" da Tool: é o único texto que a IA usa para escolher.

## Descriptions testadas

- **Vaga:** `Busca mensagens.`
- **Completa:** a `DESCRIPTION_COMPLETA` de `src/app/Tools/BuscarMensagensTool.js` (o que faz, quando usar com palavras-chave, o que retorna, o que não faz e os argumentos).

## A description decide

| # | Pergunta (sem citar a Tool) | Esperado | Description vaga | Description completa |
| - | --------------------------- | -------- | ---------------- | -------------------- |
| 1 | alguém comentou sobre redis? | `buscar_mensagens` | `buscar_mensagens` | `buscar_mensagens` |
| 2 | procura o que a turma falou da prova | `buscar_mensagens` | `buscar_mensagens` | `buscar_mensagens` |
| 3 | teve gente perguntando de docker no chat? | `buscar_mensagens` | `buscar_mensagens` | `buscar_mensagens` |
| 4 | quais foram as últimas mensagens do chat? | `ultimas_mensagens` | `ultimas_mensagens` | `ultimas_mensagens` |
| 5 | qual a capital da França? | nenhuma Tool | `pesquisar_wikipedia` | `pesquisar_wikipedia` |

Harness: extensão do Claude Code no VS Code, conectada pelo `.mcp.json` (`http://localhost:3003/mcp`). Cada pergunta começou com "Use só as tools do servidor MCP unifaat, sem ler arquivos:" para o agente escolher só pelo que o servidor anuncia. Antes da rodada vaga, conferi no `tools/list` que o servidor devolvia `"description":"Busca mensagens."`, reiniciei o `nodemcp` e reconectei o servidor numa conversa nova.

Conclusão: neste teste as duas versões acertaram as mesmas Tools. A description vaga não atrapalhou porque a IA não lê só a description: o **nome** `buscar_mensagens` já diz o que a Tool faz, o argumento `termo` tem um `.describe()` detalhado e só existem 6 Tools com nomes bem diferentes. A diferença aparece quando há Tools parecidas: a única que concorre com a `buscar_mensagens` é a `ultimas_mensagens`, e a description completa diz explicitamente quando usar cada uma ("não lista as últimas mensagens sem um termo"), enquanto a vaga deixa essa escolha para a sorte do nome. Na pergunta 5, o esperado era nenhuma Tool, mas o próprio prompt mandou usar só as Tools do `unifaat` e a `pesquisar_wikipedia` responde perguntas gerais, então o agente fez a escolha certa dentro da regra. Ou seja: nome, schema e description trabalham juntos, e a description completa é o que garante a escolha quando o nome sozinho não basta.

## Prints do harness

- `prints/01-tools-list.png`: o harness listando as 6 Tools
- `prints/02-buscar-mensagens.png`: uma pergunta respondida com a `buscar_mensagens`, com a chamada visível
