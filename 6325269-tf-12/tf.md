Nome: Sirlande Martins
RA: 6325269
GitHub: https://github.com/Sir-Jr

Tool: buscar_mensagens (`src/app/Tools/BuscarMensagensTool.js`), com a consulta no `MessageSearchService` (`src/app/Services/MessageSearchService.js`). A Tool só valida `termo` (texto obrigatório) e `limite` (1 a 50, padrão 10) com `zod` e chama `MessageSearchService.search(termo, limite)`. O Service usa `Op.iLike` com o termo como parâmetro do Sequelize, escapa os curingas `%` e `_` (o termo é procurado ao pé da letra) e devolve `autor`, `mensagem` e `horario`, da mais nova para a mais antiga. Termo sem resultado devolve `[]`; entrada inválida volta ao agente como `isError`, sem derrubar o servidor.

Por que no Service: a busca é regra de negócio do chat, não do MCP. A Tool é só uma porta de entrada, como o Controller é a porta HTTP e o Command é a do terminal. Se a consulta ficasse dentro da Tool, um `GET /api/mensagens?termo=` num Controller (como o `ReportController` faz com o `ChatReportService`, que a `ranking_do_chat` também usa), um Command ou o `@ia` do chat teriam que copiar o SQL, e qualquer ajuste (ordem, limite, escape dos curingas) teria que ser feito em vários lugares. No Service a regra é uma só, é testada uma vez e cada porta cuida apenas do seu formato de entrada e saída: a Tool valida com `zod` e devolve JSON para a IA, o Controller lê a query string e devolve HTTP.

Por que o servidor não tem IA: o servidor MCP é passivo. Ele só responde a duas perguntas do protocolo: `tools/list` (quais Tools existem, com nome, `description` e schema) e `tools/call` (executar esta Tool com estes argumentos). Quem lê a pergunta do usuário, interpreta a linguagem natural, decide se precisa de Tool, escolhe qual e monta os argumentos é o agente no harness (aqui, o Claude Code), que já tem o modelo. Assim o mesmo servidor serve a qualquer harness e a qualquer modelo (Claude Code, Cursor, Kiro, o `@ia` do chat), não gasta tokens nem precisa de chave de API, e continua determinístico e testável com um `curl`: a mesma chamada devolve sempre o mesmo dado. É por isso que a `description` é o "prompt" da Tool: é o único jeito de o servidor influenciar a escolha que a IA faz.

## A description decide

Vaga: `'Busca mensagens.'`

Completa:

> Procura no histórico do chat da turma as mensagens que contêm uma palavra ou trecho, sem diferenciar maiúsculas de minúsculas. Use quando perguntarem se alguém falou, comentou, mencionou, citou ou perguntou sobre um assunto, ou pedirem para procurar, pesquisar ou achar o que disseram de algo (ex.: "alguém falou de docker?", "procura o que falaram de prova", "quem comentou sobre redis?"). Devolve uma lista com autor, mensagem e horário de cada mensagem encontrada, da mais nova para a mais antiga; lista vazia quando ninguém usou o termo. Não serve para ver as últimas mensagens sem assunto definido (use ultimas_mensagens), não conta quem mais fala (use ranking_do_chat), não pesquisa na internet (use pesquisar_wikipedia) e é só leitura: não envia, edita nem apaga mensagens. Argumentos: termo (obrigatório), a palavra ou trecho procurado; limite (opcional, 1 a 50, padrão 10).

Como testei: Claude Code (`claude -p`, modelo Claude Opus 5.5) conectado só ao `nodemcp` por http, sem outras ferramentas, em uma sessão nova por pergunta. Troquei a `description` no código, reiniciei o `nodemcp`, conferi o texto no `tools/list` e fiz as mesmas 5 perguntas com cada versão.

| Pergunta | Esperado | Description vaga | Description completa |
| -------- | -------- | ---------------- | -------------------- |
| alguém comentou sobre redis no chat? | buscar_mensagens | buscar_mensagens `{termo: "redis", limite: 50}`: acertou | buscar_mensagens `{termo: "redis"}`: acertou |
| procura o que a galera falou de prova | buscar_mensagens | buscar_mensagens `{termo: "prova", limite: 50}`: acertou | buscar_mensagens `{termo: "prova", limite: 50}`: acertou |
| teve alguma conversa sobre docker entre os alunos? | buscar_mensagens | buscar_mensagens `{termo: "docker", limite: 50}`: acertou | buscar_mensagens `{termo: "docker", limite: 50}`: acertou |
| o que mandaram por último no chat da turma? | ultimas_mensagens | ultimas_mensagens `{limite: 10}`: acertou | ultimas_mensagens `{limite: 10}`: acertou |
| qual a capital da França? | nenhuma | nenhuma (respondeu Paris): acertou | nenhuma (respondeu Paris): acertou |

Resultado: as duas versões acertaram as 5 perguntas, e a vaga não foi pior neste teste. A IA não decide só pela `description`: ela também lê o nome (`buscar_mensagens`) e o schema, e o argumento `termo` continuou com o `.describe()` completo nas duas versões ("palavra ou trecho procurado no texto das mensagens"). Com 6 Tools bem diferentes entre si, isso bastou para um modelo forte. A `description` completa continua necessária porque é ela que garante a escolha quando essas pistas faltam: com um nome genérico (`tool1`), um modelo menor, mais Tools parecidas (outra busca, em tarefas ou na Wikipédia) ou perguntas sem a palavra "chat", a vaga não diz que a busca é no chat da turma, que não diferencia maiúsculas, que lista vazia é resposta normal nem quando usar a `ultimas_mensagens` no lugar. Ou seja, o teste mostrou que nome e schema também fazem parte do "prompt" da Tool, não só a `description`.

## Harness

Servidor conectado no Claude Code com `claude mcp add --transport http unifaat http://localhost:3003/mcp`.

![tools/list no harness com as 6 Tools](print-tools-list.png)

![pergunta respondida com a buscar_mensagens](print-buscar-mensagens.png)
