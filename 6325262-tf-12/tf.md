Nome: Gabriel de Souza Oliveira
RA: 6325262
GitHub: https://github.com/biel334

Tool: buscar_mensagens

Por que no Service: a consulta é uma regra de negócio que pode ter mais de uma porta de entrada. Hoje quem chama é a Tool MCP, mas um Controller HTTP (como o ReportController faz com o ChatReportService) poderia usar a mesma busca sem copiar código. A Tool só valida a entrada e delega; se a consulta mudar, muda em um lugar só.

Por que o servidor não tem IA: o servidor MCP é passivo. Ele só responde ao tools/list (nome, description e argumentos de cada Tool) e ao tools/call (executa e devolve o resultado). Quem lê a pergunta, compara com as descriptions e escolhe a Tool é o agente no harness, que usa a LLM. Por isso a description é o prompt da Tool, e o mesmo servidor serve para qualquer harness.

Description vaga: "busca mensagens"

| Pergunta | Description vaga | Description completa |
| -------- | ---------------- | -------------------- |
| Alguém comentou sobre redis? | PREENCHER | PREENCHER |
| Procura o que falaram de prova | PREENCHER | PREENCHER |
| Teve alguma menção a docker na conversa? | PREENCHER | PREENCHER |
| Quais foram as últimas 5 mensagens do chat? (esperado: ultimas_mensagens) | PREENCHER | PREENCHER |
| Qual a capital da França? (esperado: nenhuma Tool) | PREENCHER | PREENCHER |
