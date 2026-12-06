Nome: Hector Marcelo Pedroso dos Santos
RA: 6125136
GitHub: https://github.com/hectorbackfront

Tool: buscar_mensagens (`src/app/Tools/BuscarMensagensTool.js`, consulta em `src/app/Services/ChatSearchService.js`)

Por que no Service: a Tool é só uma porta de entrada: valida os argumentos (zod) e delega. A consulta (`Op.iLike` na tabela `messages`, ordenação, limite) é regra de negócio e deve existir uma vez só: o mesmo Service pode ser chamado por outras portas de entrada (um Controller HTTP, como o `ReportController` faz com o `ChatReportService`, um Command, outro Job) sem copiar SQL, e pode ser testado sem subir o servidor MCP. Se a consulta ficasse dentro da Tool, qualquer outra entrada teria de duplicá-la, e uma correção (como escapar os curingas `%` e `_` do LIKE) teria de ser feita em vários lugares.

Por que o servidor não tem IA: o servidor MCP é passivo, como uma API: só responde `tools/list` (devolve nome, description e schema de cada Tool) e `tools/call` (executa a Tool pedida e devolve o resultado). Quem tem a LLM é o agente (o harness): é ele que lê as descriptions, escolhe qual Tool chamar e com quais argumentos, e depois usa o resultado para responder. Separar assim mantém o servidor barato, determinístico e sem chave de provedor, e permite que qualquer agente (Claude Code, Cursor, Kiro) use as mesmas Tools sem mudar o servidor.

## A description decide

Como medi: servidor `_mcp.js` (HTTP) rodando com um Postgres de teste com 7 mensagens do chat; para cada pergunta, uma execução nova de `claude -p` (Claude Code, modelo Haiku, sem ferramentas próprias, só o servidor MCP), lendo no log qual Tool o agente chamou. A versão vaga é `"busca mensagens"`; a completa é a entregue na parte 1. Troquei uma pela outra no código e reiniciei o servidor entre as duas rodadas. Cada pergunta foi executada uma vez por versão, então é uma amostra pequena.

| Pergunta | Description vaga | Description completa |
| -------- | ---------------- | -------------------- |
| "alguém comentou sobre redis?" (deve usar buscar_mensagens) | buscar_mensagens `{termo: "redis", limite: 10}` ✅ | buscar_mensagens `{termo: "redis"}` ✅ |
| "procura o que falaram de prova" (deve usar buscar_mensagens) | buscar_mensagens `{termo: "prova", limite: 20}` ✅ | buscar_mensagens `{termo: "prova"}` ✅ |
| "será que mencionaram o react no chat da turma?" (deve usar buscar_mensagens) | buscar_mensagens `{termo: "react"}` ✅ | buscar_mensagens `{termo: "react"}` ✅ |
| "o que a turma falou por último no chat?" (deve usar ultimas_mensagens) | ultimas_mensagens `{limite: 10}` ✅ | ultimas_mensagens `{limite: 10}` ✅ |
| "qual a capital da França?" (nenhuma Tool) | nenhuma ✅ | nenhuma ✅ |

Resultado: nas duas versões o agente acertou as 5 perguntas, então nesta amostra a description vaga não derrubou a escolha. Isso aconteceu porque o resto da interface já dava pistas: o nome `buscar_mensagens`, o argumento `termo` com `.describe()` e as descriptions bem escritas das Tools vizinhas (`ultimas_mensagens`, `ranking_do_chat`) ajudaram o agente a distinguir. A diferença apareceu nos argumentos: com a vaga o agente escolheu `limite` por conta própria (10 e 20, valores que nada no texto pedia), enquanto com a completa, que descreve o padrão e quando usar, ele usou só o `termo`. A conclusão que tiro é que a description sozinha não é a única fonte de informação (nome e schema também contam), mas é a única que diz *quando usar*, *o que não faz* e o que o resultado contém; com Tools parecidas entre si ou perguntas ambíguas, uma description de uma linha tende a falhar mais do que nesta amostra.

## Harness

Conectado com `claude mcp add --transport http unifaat http://localhost:3003/mcp`:

![tools do servidor MCP no harness (6 Tools)](print-tools.png)

![pergunta respondida com a buscar_mensagens](print-buscar-mensagens.png)
