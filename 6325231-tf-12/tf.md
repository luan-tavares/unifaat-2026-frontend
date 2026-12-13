Nome: Andreyh Rodrigues de Souza
RA: 6325231
GitHub: https://github.com/Andreyh117

Tool: buscar_mensagens

Por que no Service: a Tool é só um entrypoint (como Controller, Event, Job e Command): ela valida a entrada com o `zod` e delega. A consulta (`Op.iLike` na tabela `messages`, ordenada por `date DESC`) fica no `MessageSearchService` porque outros entrypoints podem precisar dela: um `GET /api/mensagens/busca` num Controller (com cache, igual ao `ReportController`), um Command de terminal ou um Event do websocket para busca no chat. Com a consulta no Service, existe um único lugar para corrigir/otimizar (índice, limite, formato `autor`/`mensagem`/`horario`), e a Tool continua sem SQL.

Por que o servidor não tem IA: o servidor MCP é passivo; ele só responde `tools/list` (nome, description e schema de cada Tool) e `tools/call` (executa o `handle` com os argumentos recebidos). Quem lê a pergunta do usuário, lê as descriptions e decide qual Tool chamar e com quais argumentos é o agente no harness (Claude Code, Cursor...), que tem o modelo. Por isso a `description` é o prompt da Tool: é o único texto que a IA vê. E por isso o mesmo `nodemcp` serve a qualquer harness/modelo, sem chave de API e sem custo de IA no servidor.

## A description decide

- **Vaga:** `Busca mensagens.`
- **Completa:** a `DESCRIPTION` de `src/app/Tools/BuscarMensagensTool.js` (o que faz, quando usar com palavras-chave, o que retorna, o que não faz e os argumentos).

| Pergunta | Description vaga | Description completa |
| -------- | ---------------- | -------------------- |
| TODO     | TODO             | TODO                 |

## Prints

- `tools-list.png`: TODO
- `buscar-mensagens.png`: TODO
