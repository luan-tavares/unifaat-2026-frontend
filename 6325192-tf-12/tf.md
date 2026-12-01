# TF-12 — IA e Servidor MCP

Nome: Emar Cristian Silva Teruo Ito
RA: 6325192
GitHub: https://github.com/iHawlKz7

## Tool

Tool: `buscar_mensagens` — `src/app/Tools/BuscarMensagensTool.js`. O Service `src/app/Services/BuscarMensagensService.js` consulta mensagens via Sequelize `Op.iLike` e retorna autor, mensagem e horário.

**Por que no Service?** A consulta é regra de negócio reutilizável por diferentes pontos de entrada, como um Controller HTTP ou outra Tool. A Tool deve apenas definir e validar os argumentos e delegar ao Service.

**Por que o servidor MCP não tem IA?** O servidor MCP é passivo: publica as capacidades em `tools/list` e executa chamadas em `tools/call`. O agente com LLM lê os nomes, descrições e schemas para decidir se precisa de alguma Tool e qual chamar.

## Testes automatizados

- `tools/list` retornou seis Tools, incluindo `buscar_mensagens`.
- O modelo `messages` foi inicializado sem `force` ou `alter`.
- `tools/call` consultou o PostgreSQL com fixture temporária.
- Busca não diferenciou maiúsculas e minúsculas.
- Retorno inclui `autor`, `mensagem`, `horario`.
- Consulta sem correspondência retornou `[]`.
- Fixture removida após os testes.

## Comparação das descriptions

Description vaga: `Busca mensagens.`

Description completa: texto detalhado incluído no código final (o que faz; quando usar; retorno; limitações; argumentos `.describe()`).

| Pergunta | Description vaga | Description completa | Acertou? |
| --- | --- | --- | --- |
| Alguém comentou sobre Docker no chat? | **PENDENTE: testar no harness** | **PENDENTE: testar no harness** | Conferir após teste real |
| Procure o que falaram da prova. | **PENDENTE: testar no harness** | **PENDENTE: testar no harness** | Conferir após teste real |
| Encontraram alguma conversa sobre Redis? | **PENDENTE: testar no harness** | **PENDENTE: testar no harness** | Conferir após teste real |
| Quais são as últimas mensagens do chat? | **PENDENTE: testar no harness** | **PENDENTE: testar no harness** | Conferir após teste real |
| Qual é a capital da França? | **PENDENTE: testar no harness** | **PENDENTE: testar no harness** | Conferir após teste real |

## Evidências do harness

**PENDENTE:** capturar `harness-tools.png` e `harness-chamada.png` no harness local.

## Referências

- Enunciado: https://github.com/luan-tavares/unifaat-2026-frontend/tree/main/aulas/12
- Código: https://github.com/iHawlKz7/unifaat-2026-frontend/tree/6325192-tf-12


## Evidências e limitações do experimento

O servidor MCP foi conectado ao Kiro, que reconheceu as seis Tools.

Foi confirmada a execução de `buscar_mensagens` após a pergunta
"Alguém comentou sobre Docker no chat?", utilizando a descrição completa.

Os testes técnicos de `tools/list`, `tools/call`, busca sem diferenciar
maiúsculas e minúsculas e retorno de lista vazia foram aprovados.

O experimento comparativo de cinco perguntas com cada versão da
description não foi concluído. Os campos sem resultados permanecem
em branco no CSV, sem resultados presumidos.

As capturas do Kiro estão anexadas neste diretório.
