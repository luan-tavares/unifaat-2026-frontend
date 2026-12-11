Nome: Gabriel de Souza Oliveira
RA: 6325262
GitHub: https://github.com/biel334

1. Do docker-compose para a nuvem

- `nginx-container` + `public-volume` (os estáticos do Vite) viram S3 + CloudFront. Deixo de manter um servidor ligado só para entregar arquivo, de configurar cache e de me preocupar com a latência de quem está longe: o CloudFront entrega da borda mais próxima.
- `nodeworker-container`, `nodeworkersavemessage-container` e `nodeworkerassistant-container` viram tarefas no ECS com Fargate (a mesma imagem, mudando só o `--queue`). Deixo de cuidar da máquina, do sistema operacional e de subir réplica na mão: o autoscaling pode seguir o tamanho das filas `default`, `save-message` e `assistant`.
- `postgres-container` vira RDS (PostgreSQL). Backup, failover entre zonas e patch de versão saem da minha conta; hoje, se o `postgres-volume` corromper, o problema é só meu.
- `rabbitmq-container` vira Amazon MQ (RabbitMQ gerenciado), mantendo o exchange `notifications` e as filas sem reescrever o código. Deixo de operar o broker, o disco do `rabbitmq-volume` e as atualizações.

O que continua sendo meu mesmo com tudo gerenciado: quem pode falar com quem e com quais credenciais. Se eu deixar o RDS público ou colocar o `POSTGRES_PASSWORD` dentro da imagem, a AWS não me salva (responsabilidade compartilhada). Também continuam meus o código dos Jobs, as migrations e o alerta de orçamento.

2. Fronteira e dados

Tudo fica dentro de uma VPC. A `edge-network` vira a sub-rede pública: é onde fica o ALB (e o CloudFront na frente dos estáticos), a única coisa que recebe tráfego da internet. A `data-network` vira as sub-redes privadas, sem rota direta da internet, onde ficam o RDS, o ElastiCache (Redis), o OpenSearch e o Amazon MQ. O `nodeweb-container` e o `nodewebsocket-container`, que hoje são a "ponte" por estarem nas duas redes, ficam numa sub-rede privada atrás do ALB.

Quem aceita conexão de quem, via Security Groups: o SG do ALB aceita 443 da internet; o SG da API/websocket aceita só do SG do ALB; o SG do banco aceita 5432 só do SG da API e dos workers; o SG dos workers não aceita entrada nenhuma (eles só consomem fila). Nem o ALB fala com o banco.

O banco não pode ficar em sub-rede pública mesmo com senha forte porque senha é uma camada só: fica exposto a força bruta, a uma falha do próprio Postgres e a uma senha vazada num `.env` commitado. Seria o equivalente ao `ports: - "${POSTGRES_PORT}:5432"` que hoje o compose ainda publica para desenvolvimento; em produção, o que não tem rota não é atacado.

3. O estado que impede escalar

O `ChatMessageEvent` conta as perguntas ao `@ia` no `askedByIp`, um `Map` na memória do processo do websocket. Com 3 réplicas do `nodewebsocket-container`, cada uma tem o seu `Map` e não sabe do das outras. Como o cliente pode cair em réplicas diferentes (reconexão, balanceador), o mesmo IP consegue até 30 perguntas por minuto em vez de 10, e cada pergunta vira um `AskAssistantJob` na fila `assistant`, ou seja, gasto no Bedrock triplicado sem ninguém perceber. E se a réplica reinicia, o contador zera.

A correção é tirar o contador do processo e colocar no Redis (`redis-container`, na nuvem ElastiCache), que já está na `data-network` e é compartilhado por todas as réplicas: um `INCR` na chave `ia:limit:<ip>` com `EXPIRE` de 60 segundos e bloquear quando passar de 10. O Redis é a peça certa porque é rápido, atômico e tem TTL nativo; o Postgres funcionaria, mas seria uma escrita a cada mensagem no banco que é o último a escalar.

Outro estado que impede escalar: as fotos dos usuários salvas em `storage/users`, no disco de um container só. A segunda réplica do `nodeweb` não enxerga o arquivo e a imagem quebra para metade dos acessos; a saída é gravar no S3.

4. Arquitetura, engenharia e os dois chapéus

Decisão: separar a API do trabalho pesado com fila. O `CreateUserController` não indexa o usuário no Elasticsearch na hora: ele faz `SyncUserElasticJob.dispatch('default', ...)` e quem executa é o `nodeworker-container`. É arquitetural porque o custo de reversão é alto: ela definiu cinco entrypoints, o RabbitMQ no meio e a consistência eventual (o usuário aparece na busca segundos depois). Voltar para tudo síncrono mexe em Controllers, Jobs, compose e na experiência do usuário.

Trocas: ganha escalabilidade (pico vira fila, não erro, e escalo só o worker daquela fila) e segurança (o worker fica só na `data-network`); paga em custo (mais um serviço, o broker, para operar e pagar) e em manutenção (mais peças para depurar: mensagem perdida, Job que falhou, fila crescendo sem ninguém ver). Reversibilidade fica média: o Job é uma classe isolada, então dá para trocar RabbitMQ por SQS sem mexer na regra.

Arquitetura é decidir que existe fila e quem fala com quem. Engenharia é como o `SyncUserElasticJob` é escrito: idempotente (rodar duas vezes não duplica), com retry, usando o Service certo e com log.

O PO perguntaria: o usuário pode esperar alguns segundos para aparecer na busca? Isso entra no MVP ou dá para começar síncrono? Quanto custa por mês? O Tech Lead perguntaria: o que acontece se o worker cair no meio? O Job é idempotente? Qual métrica do Prometheus avisa que a fila `default` está crescendo? Quantos workers por fila?

5. IA: codar menos e saber mais

Discordo que a IA vai nivelar o conhecimento; acho que ela aumenta a diferença. Se eu pedir "faz um chat", ela devolve um Socket.IO com um array de mensagens e um contador em memória, exatamente o `askedByIp` que quebra com 3 réplicas, e quem não sabe escalar aceita porque "funciona" na máquina. Se eu pedir "crie o Event `chat:typing` no padrão do `createEvent`, sem estado em memória, que publique no exchange `notifications` e funcione com 3 réplicas do websocket, com limite por IP no Redis com TTL de 60s", recebo outra coisa. A diferença entre os dois pedidos é o que eu aprendi no semestre, não a ferramenta.

Deixaria a IA escrever: o corpo de um Job novo, um Controller de CRUD no padrão que já existe, testes a partir de exemplos que eu definir, a config do Prometheus. Faria eu mesmo: a spec (o que o Event faz, o limite, o critério de aceite), a decisão de arquitetura (o que vai para fila, o que fica em qual rede, onde guardar estado) e a revisão linha a linha antes do PR, procurando estado em memória, porta exposta e segredo no código.

A ironia da automação me diz que, se eu deixar a IA fazer tudo, eu perco justamente a base que preciso para revisar o que ela faz, e quando quebrar em produção vou estar menos preparado. Por isso continuo subindo o compose, lendo log e usando Git e terminal na mão: a IA entra como multiplicador de algo que eu entendo, não como substituto.
