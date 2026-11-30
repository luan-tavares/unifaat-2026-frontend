# TF-12 · IA e Servidor MCP

Nome: Felipe Damasceno
RA: 6325128
GitHub: https://github.com/FelipeDesda

## A Tool criada

`src/app/Tools/BuscarMensagensTool.js` (nome: `buscar_mensagens`) e o Service
`src/app/Services/ChatMessageSearchService.js`. A Tool só valida a entrada
(`termo` com trim, `limite` entre 1 e 50) e delega ao Service, que faz a
consulta com `Op.iLike` (ignora maiúsculas), ordenada da mais nova para a mais
antiga, devolvendo `autor`, `mensagem` e `horario`. Termo sem resultado
devolve lista vazia.

## As duas versões da description

**Vaga** (uma linha):

```text
Busca mensagens.
```

**Completa** (as cinco partes da seção 9.3 do briefing):

```text
Procura mensagens do chat da turma que contenham um termo ou trecho, sem
diferenciar maiúsculas de minúsculas. Use quando perguntarem se alguém falou,
comentou ou mencionou algo, ou pedirem para procurar o que foi dito sobre um
assunto; palavras-chave incluem "falou", "comentou", "mencionou",
"procurar", "buscar" e "sobre". Retorna autor, mensagem e horário, da mais
nova para a mais antiga; se não houver correspondências, retorna uma lista
vazia. É somente leitura: não lista simplesmente as últimas mensagens, não
filtra por autor e não altera dados. Informe o argumento termo com a palavra
ou trecho procurado; limite é opcional e controla a quantidade de resultados
(1 a 50, padrão 10).
```

As duas estão exportadas no `BuscarMensagensTool.js` (`vagaDescription` e
`completaDescription`); para trocar, muda-se a linha `description:` de uma
para outra e reinicia o `nodemcp`.

## Por que a consulta fica no Service e não dentro da Tool

A consulta é uma regra de acesso a dados que pode ter mais de uma porta de
entrada. O mesmo `ChatReportService` já alimenta o `ReportController`
(rota HTTP `GET /api/relatorio`) e a Tool `ranking_do_chat`; se a busca de
mensagens ficasse dentro da Tool, qualquer outro consumidor (um Controller de
relatório, um Job, um Event) teria que duplicar a consulta ou acoplar-se ao
protocolo MCP. Com a regra no Service, a Tool MCP, o Controller e futuros
consumidores são apenas pontas de entrada finas para o mesmo código, e a
consulta pode ser testada e ajustada num lugar só.

## Por que o servidor MCP não tem IA e quem escolhe a Tool é o agente

O servidor MCP é passivo: ele só responde `tools/list` (publica nomes,
descriptions e schemas) e `tools/call` (executa a Tool pedida e devolve o
resultado). Não há LLM dentro dele, e ele nunca decide nada. Quem decide é o
agente (LLM + prompt do sistema + ciclo): a IA lê a description de cada Tool,
compara com a pergunta do usuário e escolhe responder sozinha, chamar uma
Tool ou chamar várias. É exatamente por isso que a description é o prompt da
Tool: ela é a única informação que a IA tem para decidir, já que a IA não vê
o código.

## Experimento: a description decide

Protocolo (executado no harness com o `nodemcp` no ar):

1. deixar a `description` **vaga** no `BuscarMensagensTool.js`;
2. reiniciar o container (`docker compose restart nodemcp-container`);
3. fazer as 5 perguntas abaixo, anotando a Tool que a IA escolheu;
4. trocar para a `description` **completa**, reiniciar o `nodemcp`;
5. repetir as mesmas 5 perguntas na mesma ordem;
6. salvar os prints do `tools/list` (6 Tools) e da pergunta respondida com
   `buscar_mensagens` neste diretório.

| Pergunta | Description vaga: Tool escolhida / acertou? | Description completa: Tool escolhida / acertou? |
| -------- | -------------------------------------------- | ------------------------------------------------ |
| Alguém comentou sobre Redis no chat? | a preencher | a preencher |
| Procura o que falaram de prova | a preencher | a preencher |
| O que alguém mencionou sobre Docker? | a preencher | a preencher |
| Quais foram as últimas mensagens do chat? (esperado: `ultimas_mensagens`) | a preencher | a preencher |
| Qual é a capital da França? (esperado: nenhuma Tool) | a preencher | a preencher |
