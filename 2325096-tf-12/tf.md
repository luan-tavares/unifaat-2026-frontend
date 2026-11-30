Nome: Eloísa Brandão
RA: 2325096
GitHub: https://github.com/brandelas

Tool: buscar_mensagens (`src/app/Tools/BuscarMensagensTool.js`), com a consulta em `src/app/Services/ChatSearchService.js`.

Por que no Service: a Tool é só uma porta de entrada, como o Controller, o Event e o Job. A regra "procurar mensagens do chat por palavra" não pertence ao MCP: amanhã ela pode servir a um `GET /api/mensagens/busca`, ao `ReportController`, a um Job ou a um Command. Com a consulta no `ChatSearchService`, todos usam o mesmo código, do mesmo jeito que o `ranking_do_chat` e o `GET /api/relatorio` reaproveitam o `ChatReportService`. Se ela ficasse dentro da Tool, cada porta nova copiaria a consulta e as cópias iam divergir. Além disso, a Tool fica com uma responsabilidade só: validar a entrada (zod) e delegar.

Por que o servidor MCP não tem IA: o servidor MCP é passivo. Ele só responde a duas perguntas do protocolo: `tools/list` (quais Tools existem, com nome, `description` e schema) e `tools/call` (execute esta Tool com estes argumentos). Quem lê a pergunta da pessoa, entende o que ela quer, compara com as `description`s e decide qual Tool chamar (e com quais argumentos) é o agente, ou seja, o modelo dentro do harness (ou o `AssistantService` no caso do `@ia` do chat). Por isso o servidor não precisa de modelo, chave de API nem custo de IA, e qualquer harness pode usar as mesmas Tools. Também por isso a `description` é o prompt da Tool: ela é tudo o que o agente vê para decidir.

## A description decide

Description vaga:

> Busca mensagens.

Description completa (a entregue):

> Procura, nas mensagens gravadas no chat da turma, as que contêm uma palavra ou trecho, sem diferenciar maiúsculas de minúsculas. Use quando perguntarem se alguém falou, comentou, mencionou, citou ou perguntou sobre um assunto no chat, ou pedirem para procurar, buscar, achar ou pesquisar o que disseram sobre algo (ex.: "alguém falou de docker?", "procura o que comentaram sobre a prova", "quem mencionou redis?"). Retorna uma lista com autor, mensagem e horário, da mais nova para a mais antiga; se ninguém falou do termo, retorna uma lista vazia. NÃO lista as últimas mensagens sem um termo (para isso use ultimas_mensagens), não conta quem mais fala (use ranking_do_chat), não pesquisa fora do chat (use pesquisar_wikipedia) e não envia nem altera mensagens: só leitura. Argumentos: termo (obrigatório, a palavra ou trecho procurado) e limite (opcional, de 1 a 50, padrão 10).

Harness usado: GitHub Copilot no VS Code, em modo Agent, conectado ao `nodemcp` por HTTP (`http://localhost:3003/mcp`, arquivo `.vscode/mcp.json` numa pasta vazia, para o agente não ler o código do projeto). Cada pergunta foi feita num chat novo. Para a versão vaga, troquei `DESCRIPTION_COMPLETA` por `DESCRIPTION_VAGA` no `createTool`, reiniciei o `nodemcp-container` e o servidor no VS Code; depois voltei para a completa. Na troca, precisei recriar a conexão no VS Code, por isso o servidor aparece como `unifaat` num print e como `unifaat2` no outro: é o mesmo `nodemcp`, na mesma URL.

| Pergunta | Tool esperada | Description vaga | Description completa |
| -------- | ------------- | ---------------- | -------------------- |
| Alguém comentou sobre docker no chat? | buscar_mensagens | buscar_mensagens ✅ | buscar_mensagens ✅ |
| Procura o que a turma falou da prova | buscar_mensagens | buscar_mensagens ✅ | buscar_mensagens ✅ (antes tentou o "Search Code" do próprio Copilot, que falhou) |
| Tem alguma mensagem mencionando redis? | buscar_mensagens | buscar_mensagens ✅ | buscar_mensagens ✅ |
| O que foi dito por último no chat? | ultimas_mensagens | ultimas_mensagens ✅ | ultimas_mensagens ✅ |
| Qual a capital da França? | nenhuma | nenhuma ✅ | pesquisar_wikipedia ❌ |

Conclusão: neste teste a diferença entre as duas versões foi menor do que eu esperava: com as duas, o agente escolheu a Tool certa nas quatro perguntas sobre o chat. Acredito que isso aconteceu porque há só seis Tools, o nome `buscar_mensagens` já explica muito e as perguntas usaram palavras próximas do nome ("mensagem", "procura"); além disso, o schema (o `.describe()` do `termo` e do `limite`) é o mesmo nas duas versões, então a vaga ainda dizia que a Tool recebe um termo. A diferença apareceu nos detalhes: com a vaga, o agente pediu sempre o limite máximo (50), enquanto com a completa usou o padrão (10) em duas das três buscas. O erro da pergunta 5 (com a completa, ele usou a `pesquisar_wikipedia` em vez de responder direto) não tem a ver com a `buscar_mensagens`: a description da Tool da Wikipedia convida a usá-la para fatos do mundo, e a mesma pergunta teve resposta direta na outra rodada, o que mostra que o agente também varia de uma execução para outra. A description completa faz mais diferença quando há Tools parecidas competindo (como `buscar_mensagens` e `ultimas_mensagens`): é ela que diz quando usar cada uma e o que cada uma NÃO faz, em vez de deixar a decisão só para o nome.

## Prints do harness

- `tools-list.png`: o harness listando as 6 Tools
- `buscar-mensagens.png`: uma pergunta respondida com a `buscar_mensagens`, com a chamada da Tool visível
