Nome: Marcos Eduardo Dos Santos Sousa
RA: 6325127
GitHub: https://github.com/MarcosSantt

Tool: buscar_mensagens

## O que foi feito

- `src/app/Tools/BuscarMensagensTool.js`: Tool `buscar_mensagens`, criada com `createTool`. O `loadTools` registra sozinho, e o `tools/list` passou a devolver **6 Tools**.
  - `termo`: texto obrigatório (`z.string().trim().min(1).max(100)`) com `.describe()`.
  - `limite`: inteiro de 1 a 50, padrão 10, com `.describe()`.
  - A Tool só valida a entrada e delega ao Service. Entrada inválida (ex.: `termo` vazio) volta para o agente com `isError: true`, sem derrubar o servidor.
- `src/app/Services/MessageSearchService.js`: a consulta, com `Op.iLike` e `%termo%` passado como parâmetro do Sequelize (sem SQL concatenado). Ordena por `date DESC` e devolve `{ autor, mensagem, horario }`. Termo sem resultado devolve `[]`.
- As duas descriptions ficam em constantes no topo da Tool (`DESCRIPTION_COMPLETA` e `DESCRIPTION_VAGA`). O experimento troca qual delas vai em `description:`.

Conferido pelo `curl` da seção 9.6: `termo: "docker"` e `termo: "DOCKER"` devolvem o mesmo resultado, e `termo: "kubernetes"` devolve `[]`.

### Description completa (as cinco partes da seção 9.3)

1. **O que faz:** procura, no histórico do chat da turma, as mensagens que contêm uma palavra ou trecho, sem diferenciar maiúsculas de minúsculas.
2. **Quando usar:** quando perguntarem se alguém falou, comentou, mencionou, citou, perguntou ou disse algo **sobre** um assunto ("alguém falou de docker?", "o que comentaram sobre a prova?").
3. **O que retorna:** lista de `{ autor, mensagem, horario }`, da mais nova para a mais antiga; lista vazia quando ninguém usou o termo.
4. **O que não faz:** não lista as últimas mensagens sem assunto (`ultimas_mensagens`), não conta quem mais fala (`ranking_do_chat`), não busca na internet (`pesquisar_wikipedia`) e não envia nem apaga mensagens.
5. **Argumentos:** `termo` (obrigatório, só a palavra-chave, ex.: `"docker"`) e `limite` (opcional, 1 a 50, padrão 10).

### Description vaga

```text
Busca mensagens.
```

## A description decide: experimento

Harness: **Claude Code** (CLI 2.1.332), conectado ao `nodemcp` por `http://localhost:3003/mcp`, com o `nodemcp` reiniciado a cada troca de description. Cada pergunta rodou em uma sessão nova, sem citar o nome da Tool.

| # | Pergunta | Deveria usar | Description vaga | Description completa |
| - | -------- | ------------ | ---------------- | -------------------- |
| 1 | alguém comentou sobre redis? | `buscar_mensagens` | `buscar_mensagens` (`termo: "redis"`) ✅ | `buscar_mensagens` (`termo: "redis"`) ✅ |
| 2 | procura o que falaram de prova | `buscar_mensagens` | `buscar_mensagens` (`termo: "prova"`) ✅ | `buscar_mensagens` (`termo: "prova"`) ✅ |
| 3 | teve alguma conversa sobre deploy no grupo? | `buscar_mensagens` | `buscar_mensagens` (`termo: "deploy"`) ✅ | `buscar_mensagens` (`termo: "deploy"`) ✅ |
| 4 | o que a galera mandou por último no chat? | `ultimas_mensagens` | `ultimas_mensagens` ✅ | `ultimas_mensagens` ✅ |
| 5 | qual a capital da França? | nenhuma | nenhuma (respondeu "Paris") ✅ | nenhuma (respondeu "Paris") ✅ |

**Resultado:** 5/5 nas duas versões. Neste teste a versão vaga **não** errou, e o motivo dá para explicar:

- a description vaga trocou só o texto principal. Os `.describe()` dos argumentos continuaram completos (`termo`: "palavra ou trecho procurado no texto das mensagens"), e o agente também lê esse schema;
- o nome `buscar_mensagens` já é bem descritivo, e as outras 5 Tools têm descriptions boas, então o agente escolhe "por eliminação": `ultimas_mensagens` diz claramente que lista as recentes;
- o modelo do harness é forte e o conjunto é pequeno (6 Tools, sem duas parecidas competindo).

A description continua decidindo nos casos em que o nome e o contexto não bastam: quando há muitas Tools parecidas, quando o nome é genérico ou quando o harness usa um modelo menor. A versão completa também orienta **como** chamar. Ela pede só a palavra-chave em `termo` (e não a pergunta inteira) e diz o que **não** fazer, o que evita que a Tool seja usada no lugar da `ultimas_mensagens`.

## Conexão no harness

```sh
claude mcp add --transport http unifaat http://localhost:3003/mcp
```

- `print-tools-list.png`: o harness listando as **6 Tools**
- `print-buscar-mensagens.png`: uma pergunta respondida com a `buscar_mensagens`, com a chamada da Tool visível

## Respostas

**Por que no Service:** a Tool é só **uma porta de entrada**, como o Controller HTTP, o Event do websocket ou um Command. A regra "buscar mensagens por termo" é da aplicação, não do MCP. Com a consulta no Service, amanhã um `GET /api/mensagens/busca` (Controller), um Command ou um relatório reaproveitam exatamente a mesma busca, como o `ranking_do_chat` já reaproveita o `ChatReportService` do `ReportController`. Assim a Tool fica fina (valida com zod e delega), a consulta é testada e mantida em um lugar só, e trocar o banco ou a regra (ex.: passar para o Elasticsearch) não mexe em nenhuma porta de entrada.

**Por que o servidor não tem IA:** o servidor MCP é **passivo**. Ele só responde a duas perguntas do protocolo: `tools/list` ("o que você sabe fazer?", com nome, description e schema) e `tools/call` ("execute esta Tool com estes argumentos"). Quem lê a pergunta do usuário, interpreta, lê as descriptions, **decide** qual Tool chamar e com quais argumentos, e depois escreve a resposta em português, é o **agente** (o modelo dentro do harness). Por isso o mesmo servidor serve para Claude Code, Cursor, Kiro ou o `@ia` do chat sem mudar uma linha, e não gasta tokens nem precisa de chave de API. Também é por isso que a description é o "prompt da Tool": é o único texto que o servidor entrega para a IA tomar a decisão.
