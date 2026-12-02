Nome: Gabriel Reis Cunha
RA: 6325149
GitHub: https://github.com/gabrielreis354

Tool: buscar_mensagens

Por que no Service: a consulta é regra de negócio, e a Tool é só mais uma porta de entrada para ela, como o Controller e o Job. Fica em `ChatMessageSearchService`, e a Tool só valida a entrada (zod) e delega. Assim qualquer outro ponto pode reaproveitar a busca sem copiar a consulta: foi o que a aula fez com o `ChatReportService`, usado ao mesmo tempo pelo `ReportController` e pela Tool `ranking_do_chat`. Também há uma regra só para corrigir, como o escape de `%` e `_` no `LIKE`, e a Tool continua fina e sem acesso direto ao banco.

Por que o servidor não tem IA: o servidor MCP é passivo, ele só responde `tools/list` (nome, `description` e schema de cada Tool) e `tools/call` (executa a Tool e devolve o resultado). Quem lê as descrições e decide qual Tool chamar, e com quais argumentos, é o agente, o LLM do harness (aqui, o Claude Code). O servidor nem sabe a pergunta do usuário. Por isso a `description` é o "prompt" da Tool: é a única informação que o agente tem para escolher.

Experimento (Claude Code em modo não interativo, `claude-sonnet-5-5`, uma sessão nova por pergunta, sem ferramentas nativas, sem `CLAUDE.md` e sem memória, só o `nodemcp` com as 6 Tools; 1 execução por combinação, sem repetir):

| Pergunta | Esperado | Description vaga ("busca mensagens") | Description completa |
| -------- | -------- | ------------------------------------ | -------------------- |
| Alguém comentou sobre redis? | buscar_mensagens | buscar_mensagens (termo "redis", limite 50) ✅ | buscar_mensagens (termo "redis") ✅ |
| Procura o que falaram de prova | buscar_mensagens | buscar_mensagens (termo "prova", limite 20) ✅ | buscar_mensagens (termo "prova") ✅ |
| Teve gente falando de docker no chat? | buscar_mensagens | buscar_mensagens (termo "docker", limite 20) ✅ | buscar_mensagens (termo "docker") ✅ |
| Qual foi a última coisa que a turma falou? | ultimas_mensagens | ultimas_mensagens (limite 5) ✅ | ultimas_mensagens (limite 5) ✅ |
| Qual a capital da França? | nenhuma | nenhuma, respondeu "Paris" ✅ | nenhuma, respondeu "Paris" ✅ |

Resultado: 5 de 5 com as duas versões, então neste teste a `description` não mudou a escolha da Tool. A única diferença observada foi nos argumentos: com a vaga, o agente escolheu `limite` 50 e 20 por conta própria; com a completa, usou o padrão (10). Não dá para concluir que a `description` não importa. Neste cenário pesam o nome autoexplicativo (`buscar_mensagens`), a pergunta quase literal ao nome e só 6 Tools, com `ultimas_mensagens` bem distinta. Uma descrição vaga tende a falhar com nomes menos claros, muitas Tools parecidas ou perguntas ambíguas, o que não foi testado aqui.

Prints do harness: `print-tools.png` (as 6 Tools listadas) e `print-chamada.png` (pergunta respondida com a chamada de `buscar_mensagens` visível).
