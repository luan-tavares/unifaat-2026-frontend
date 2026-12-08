# TF-12 — Teste real de escolha da Tool no harness

Conecte ao servidor MCP em `http://localhost:3003/mcp` (por exemplo, no Claude Code: `claude mcp add --transport http unifaat http://localhost:3003/mcp`).

1. Com a descrição **vaga** (substitua temporariamente a `description` da Tool por `Busca mensagens.`, reinicie `docker compose restart nodemcp-container`), faça as 5 perguntas abaixo. Registre o nome da Tool efetivamente chamada no arquivo `resultado-experimento.csv`.
2. Restaure a descrição **completa** rodando novamente o script `bash tf12_automatico.sh` — ATENÇÃO: isso refaz os testes, mas preserva resultados e prints. Reinicie o MCP e repita as mesmas perguntas.
3. Capture telas reais do seu harness: `harness-tools.png` mostrando as seis Tools e `harness-chamada.png` mostrando a chamada `buscar_mensagens`.
4. Salve os dois PNGs dentro da pasta `6325192-tf-12/`.
5. Preencha `resultado-experimento.csv` com os nomes reais de Tools; use `nenhuma` quando o agente responder sem Tool. **Não invente resultados.**
6. Rode `bash tf12_automatico.sh --finalizar` para atualizar relatório, commitar, enviar e criar PR (se `gh` estiver autenticado).

Perguntas (não cite os nomes das Tools):
- Alguém comentou sobre Docker no chat?
- Procure o que falaram da prova.
- Encontraram alguma conversa sobre Redis?
- Quais são as últimas mensagens do chat?
- Qual é a capital da França?

O experimento exige decisões reais de uma IA no harness: um teste de API não substitui essa evidência.
