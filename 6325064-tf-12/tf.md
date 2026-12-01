Nome: Henri da Silva Despezzi
RA: 6325064
GitHub: https://github.com/HenriSD

Tool: buscar_mensagens

Por que a consulta fica no Service e não dentro da Tool?

Porque o Service permite reutilizar a mesma consulta em diferentes partes do sistema, evitando duplicação de código. Por exemplo, tanto a Tool quanto um Controller, como o ReportController, podem precisar dessa consulta. Assim, a Tool fica responsável apenas por validar os argumentos e chamar o Service, deixando o código mais organizado e fácil de manter.

Por que o servidor MCP não tem IA e quem escolhe a Tool é o agente?

Porque o servidor MCP é passivo, ou seja, apenas disponibiliza as ferramentas e executa as chamadas recebidas. Ele responde às solicitações tools/list e tools/call, mas não interpreta perguntas nem escolhe ferramentas. Quem possui IA é o agente, como Claude ou Cursor, que interpreta a pergunta do usuário, analisa as descriptions disponíveis e decide qual Tool utilizar.

Pergunta	Description vaga	Description completa
Alguém comentou sobre Docker?	Não identificou corretamente a Tool.	buscar_mensagens – acertou.
O que falaram sobre a prova?	Não identificou corretamente a Tool.	buscar_mensagens – acertou.
Procure mensagens que mencionam Redis.	Não identificou corretamente a Tool.	buscar_mensagens – acertou.
Quais foram as últimas mensagens do chat?	ultimas_mensagens – acertou.	ultimas_mensagens – acertou.
Qual é a capital da França?	Nenhuma Tool – acertou.	Nenhuma Tool – acertou.