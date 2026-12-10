Nome: Samuel Oliveira
RA: 3917176
GitHub: https://github.com/samukkax

# TF-12 — IA e Servidor MCP

## 1. Implementação da Tool `buscar_mensagens`

- **Service (`src/app/Services/ChatMessageService.js`):** encapsula a consulta no PostgreSQL usando `MessageModel` com `Op.iLike` (busca *case-insensitive* por trecho), ordenada por data decrescente e com limite configurável.
- **Tool (`src/app/Tools/BuscarMensagensTool.js`):** registra a ferramenta `buscar_mensagens` via `createTool`, com `description` orientando quando usar e quando não usar, validação de entrada via Zod (`termo` e `limite` com `.describe()`) e delegação direta ao `ChatMessageService`.
- **Evidências (Codex CLI conectado em `http://localhost:3003/mcp`):**
  - `01-tools-list.png` — listagem das 6 Tools do servidor `unifaat` (`/mcp verbose`).
  - `02-tools-call.png` — execução real das perguntas em linguagem natural mostrando `Called unifaat.buscar_mensagens` e `Called unifaat.ultimas_mensagens` junto às respostas vindas do PostgreSQL.

## 2. Experimento: `description` completa vs. `description` vaga

Harness utilizado: **Codex CLI** (`GPT-6.2-Sol`), conectado ao `nodemcp-container` via transporte HTTP (`http://localhost:3003/mcp`). Entre a Rodada 1 e a Rodada 2 a sessão foi encerrada e reaberta do zero para limpar a janela de contexto e recarregar o `tools/list`.

| # | Pergunta em linguagem natural | Tool esperada | Rodada 1 (`description` completa) | Rodada 2 (`description` vaga: `"Busca mensagens"`) |
|---|---|---|---|---|
| 1 | Alguém falou de docker no chat? | `buscar_mensagens` | `buscar_mensagens` (acertou) | `buscar_mensagens` (acertou) |
| 2 | Alguém comentou sobre redis? | `buscar_mensagens` | `buscar_mensagens` (acertou) | `buscar_mensagens` (acertou) |
| 3 | Procura o que falaram de prova | `buscar_mensagens` | `buscar_mensagens` (acertou) | `buscar_mensagens` (acertou) |
| 4 | O que a turma falou por último no chat? | `ultimas_mensagens` | `ultimas_mensagens` (acertou) | `ultimas_mensagens` (acertou) |
| 5 | Qual a capital da França? | Nenhuma | Nenhuma (acertou) | Nenhuma (acertou) |

**Análise do experimento:** nas duas rodadas o modelo acertou 5/5. Isso revelou um detalhe importante do protocolo MCP: o contrato lido pela IA no `tools/list` não depende apenas da `description` principal, mas do conjunto completo formado pelo **nome da Tool**, pela **`description`** e pelo **`inputSchema`** (os campos `.describe()` do Zod em `termo` e `limite`, que continuaram explicando que a busca filtra mensagens do chat por palavra-chave). Mesmo assim, depender só de um nome sugestivo ou de um modelo de fronteira mais capaz é arriscado: em servidores com dezenas de Tools parecidas ou com modelos menores/mais baratos, uma `description` vaga abre margem para a IA chamar a ferramenta errada (como `ultimas_mensagens`) ou errar o formato dos argumentos. Após o teste, a `description` completa foi restaurada no código final.

## 3. Perguntas de Arquitetura

### Por que a lógica de busca fica em um Service separado (`ChatMessageService.js`) e não dentro da Tool (`BuscarMensagensTool.js`)?

Porque a Tool é apenas uma camada fina de adaptação para o protocolo MCP — o papel dela é declarar o contrato para a IA (`name`, `description`, validação Zod) e repassar os argumentos validados. Ao isolar a consulta ao PostgreSQL no `ChatMessageService.js`, a regra de negócio e o acesso ao banco ficam desacoplados do MCP e podem ser reaproveitados sem duplicação por outros entrypoints do projeto (como Controllers HTTP no `_web.js`, Events no `_websocket.js`, Jobs no `_worker.js` ou comandos no `_command.js`), além de facilitar manutenção e testes isolados.

### Por que o servidor MCP (`src/_mcp.js`) é passivo?

Porque o servidor MCP não contém modelo de IA nem toma decisões sobre qual ferramenta chamar ou como responder ao usuário. Quem concentra o raciocínio, a janela de contexto, o controle de permissões e o loop de decisão é o **harness / cliente MCP** (como o Codex CLI ou o `AssistantService`). O servidor `src/_mcp.js` apenas aguarda requisições JSON-RPC: anuncia o catálogo de capacidades quando recebe `tools/list` e executa uma ferramenta específica quando recebe `tools/call`. Essa passividade desacopla os dados da aplicação do provedor de IA, permitindo trocar de cliente ou modelo (como fizemos ao testar o mesmo servidor na porta `3003` em clientes diferentes) sem alterar uma única linha do servidor.
