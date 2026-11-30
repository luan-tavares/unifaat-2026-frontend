Nome: Weslley Lucas
RA: 6325226
GitHub: https://github.com/lucaskenway

Tool: buscar_mensagens (`src/app/Tools/BuscarMensagensTool.js`), com a consulta em `src/app/Services/MessageSearchService.js`.

Por que no Service: a Tool é só uma porta de entrada, como o Controller, o Event e o Job. Se a consulta ficasse dentro da Tool, só o servidor MCP poderia usá-la. Amanhã um `GET /api/mensagens/busca` no `ReportController`, um Command de terminal ou o próprio `@ia` precisariam copiar o mesmo `findAll` com `Op.iLike`, e cada cópia poderia divergir (uma esquece o `order`, outra o `limit`, outra o escape do `%`). Com o Service, a regra de negócio é uma só e as portas só traduzem a entrada: a Tool valida com `zod` e chama `MessageSearchService.search(termo, limite)`, do mesmo jeito que a `ranking_do_chat` reaproveita o `ChatReportService` do `/api/relatorio`. Também fica mais fácil testar a busca sem subir o servidor MCP.

Por que o servidor não tem IA: o servidor MCP é passivo. Ele só responde a duas perguntas do protocolo: `tools/list` (quais Tools existem, com nome, `description` e schema) e `tools/call` (execute esta Tool com estes argumentos). Quem lê a pergunta do usuário, lê as `description`s e decide qual Tool chamar e com que argumentos é o agente (o modelo dentro do harness: Claude Code, Cursor, o worker do `@ia`). Assim o mesmo servidor serve a qualquer agente e a qualquer modelo, sem chave de API nem custo de IA no servidor, e a lógica fica determinística: dado o mesmo `tools/call`, ele devolve o mesmo resultado. É por isso que a `description` é o "prompt" da Tool: é a única coisa que o agente vê para decidir.

## A Tool

- `termo`: texto obrigatório (`z.string().trim().min(1)`), com `.describe()`.
- `limite`: inteiro de 1 a 50, padrão 10, com `.describe()`.
- A busca usa `Op.iLike` com o termo como parâmetro do Sequelize (sem SQL concatenado). `%` e `_` digitados pelo usuário são escapados, então valem como texto e não como curinga.
- Devolve `autor`, `mensagem` e `horario`, da mais nova para a mais antiga. Termo sem resultado devolve `[]`.
- Argumento inválido (termo vazio, `limite` 99) volta para o agente como `isError`, sem derrubar o servidor.

Conferido com `curl` no `tools/call`: `docker` e `DOCKER` devolvem as mesmas 3 mensagens; `PROVA` acha "prova" e "PROVA"; `xyzinexistente` e `100%` devolvem `[]`. O `tools/list` devolve 6 Tools: `buscar_mensagens`, `listar_tarefas`, `listar_usuarios`, `pesquisar_wikipedia`, `ranking_do_chat` e `ultimas_mensagens`.

## A description decide

Vaga: `Busca mensagens.` (constante `DESCRIPTION_VAGA`)

Completa: a constante `DESCRIPTION_COMPLETA`, que é a usada pela Tool. Ela tem as cinco partes da seção 9.3: o que faz, quando usar (com palavras-chave como falou, comentou, mencionou e exemplos de pergunta), o que retorna (autor, mensagem e horário, mais nova primeiro, lista vazia se não achar), o que não faz (não lista as últimas sem assunto, não conta ranking, é só leitura) e os argumentos.

Como testei: troquei `description: DESCRIPTION_COMPLETA` por `DESCRIPTION_VAGA`, reiniciei o servidor e conferi no `tools/list` que a description mudou. Para cada versão fiz as 5 perguntas no Claude Code 2.1.332 (modelo `claude-opus-5-5`), ligado só ao servidor `unifaat` (`--strict-mcp-config`) e sem as ferramentas próprias do harness, e anotei a Tool que o agente chamou.

| Pergunta | Esperado | Description vaga | Description completa | Acertou? |
| -------- | -------- | ---------------- | -------------------- | -------- |
| alguém comentou sobre redis no chat da turma? | `buscar_mensagens` | `buscar_mensagens` (`termo: "redis"`) | `buscar_mensagens` (`termo: "redis"`) | sim / sim |
| procura o que a galera falou da prova | `buscar_mensagens` | `buscar_mensagens` (`termo: "prova"`) | `buscar_mensagens` (`termo: "prova"`) | sim / sim |
| teve gente com problema no docker? me mostra o que disseram | `buscar_mensagens` | `buscar_mensagens` (`termo: "docker"`) | `buscar_mensagens` (`termo: "docker"`) | sim / sim |
| o que a turma mandou por último no chat? | `ultimas_mensagens` | `ultimas_mensagens` (`limite: 10`) | `ultimas_mensagens` (`limite: 10`) | sim / sim |
| qual a capital da França? | nenhuma | nenhuma (respondeu direto) | nenhuma (respondeu direto) | sim / sim |

Testei também duas perguntas mais ambíguas, porque a description da `ultimas_mensagens` diz "se alguém mandou determinada mensagem": "alguém mandou alguma mensagem sobre o briefing?" e "o Renji falou alguma coisa de compose?". Nas duas versões o agente escolheu a `buscar_mensagens` (`termo: "briefing"` e `termo: "compose"`).

O que concluí: neste teste as duas versões acertaram tudo, e o resultado foi diferente do que eu esperava. A description vaga não ficou sozinha: o agente também lê o **nome** (`buscar_mensagens` já diz o que faz) e o **schema**, e o `.describe()` do `termo` ("Palavra ou trecho procurado no texto das mensagens") explica o resto. Ou seja, o "prompt" da Tool é o conjunto nome + description + schema, e um modelo forte compensa uma description fraca quando o nome e os argumentos são claros. A description completa continua valendo: ela não depende dessa sorte (com um nome genérico como `tool1` ou um modelo menor, "Busca mensagens." não diz nada), diz o que a Tool **não** faz para desempatar com a `ultimas_mensagens` e a `ranking_do_chat`, e avisa que a lista vazia é resposta válida, não erro.

## Extra: o tema dos outros TFs

O chat continua com o tema Bleach do TF-09/10/11 (shihakusho preto e branco, reiatsu laranja, botões de golpe dos personagens), agora junto com o `@ia` da aula:

- a resposta do bot tem bolha própria (`chat-bubble bot`): borda tracejada azul espiritual, para não confundir com as pessoas, e quebra de linha preservada;
- o "pensando" vira "🤖 ia está recitando o kidō: consultando as Tools do servidor MCP..." e pulsa enquanto espera (parado com `prefers-reduced-motion`);
- o menu do `@` ganhou fundo e borda laranja, porque a `list-group` do tema é transparente e o menu fica por cima do feed.

## Prints do harness

Servidor conectado com `claude mcp add --transport http unifaat http://localhost:3003/mcp`.

Os dois prints entram neste diretório em um commit seguinte, nesta mesma branch:

- `tools-list.png`: o Claude Code listando as 6 Tools do servidor `unifaat`
- `buscar-mensagens.png`: a pergunta "alguém comentou sobre redis?" respondida com a chamada da `buscar_mensagens` visível
