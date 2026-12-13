Nome: Rafael Maruca
RA: 6322006
GitHub: https://github.com/rafadical

1. Do docker-compose para a nuvem

O `nginx-container` com o `public-volume` vira S3 + CloudFront: o `nodevitecompiler` só faz o `vite build` no deploy, e deixa de ser nosso manter o Nginx de pé e servir os estáticos perto do usuário.
O `nodeworker-container` vira ECS com Fargate, escalando pelo tamanho das filas `sync-elastic` e `save-message`: não cuidamos mais da máquina nem de decidir à mão quantos workers ligar.
O `postgres-container` vira RDS: backup, failover entre zonas e patch do Postgres passam a ser do provedor, e o `postgres-volume` deixa de ser o único lugar onde os dados existem.
O `rabbitmq-container` vira Amazon MQ: não operamos mais o broker nem o disco das filas, e o `createJob`/`dispatch` continua igual, porque ainda é AMQP.
O que continua nosso é o que roda NA nuvem: as migrations e os índices, os Security Groups (quem fala com quem) e o `JWT_SECRET`. Ele sai do `.env` para o Secrets Manager, mas quem protege e rotaciona somos nós.

2. Fronteira e dados

A rede vira uma VPC. A `edge-network` vira a sub-rede pública, só com o ALB (que repassa `/api/` e `/socket.io/`, como o Nginx) e o CloudFront.
A `data-network` vira sub-redes privadas, sem rota de entrada da internet, com RDS, ElastiCache, OpenSearch e Amazon MQ. Ali também ficam o `nodeweb`, o `nodewebsocket`, o `nodemcp` e os workers, que são as "pontes": recebem do ALB e consultam os dados.
Nos Security Groups, o SG do ALB aceita 443 da internet; o da API e do websocket aceita só o SG do ALB; o do RDS aceita a 5432 só do SG da API e dos workers; e os workers não aceitam entrada nenhuma, porque só consomem fila.
É a tradução do Postgres sem `ports:` e do Nginx que nem resolve `postgres_host`.
O banco não vai para a sub-rede pública nem com senha forte: senha é uma camada só e vaza (um `.env` commitado, um log), e uma 5432 exposta é achada por varredura em minutos e fica sujeita a falhas do próprio Postgres antes de qualquer senha. Na rede privada, quem está fora não tem nem rota até ele.

3. O estado que impede escalar

O `chat:message` conta as perguntas ao `@ia` num `Map` (`askedByIp`) na memória do `_websocket.js`.
Com 3 réplicas do `nodewebsocket-container` existem três `Map` separados: o mesmo IP faz 10 perguntas por minuto em cada uma, até 30 por minuto, o gasto no Bedrock triplica sem aviso e o contador zera quando uma réplica reinicia.
A correção é tirar o estado do processo e pôr no Redis, que já está na `data-network`: `INCR ia:ip:<ip>` e, no primeiro, `EXPIRE` de 60 s.
Todas as réplicas leem o mesmo contador atômico, a regra volta a ser 10 por minuto com qualquer número de réplicas e o TTL limpa sozinho. O websocket vira descartável.
Outro estado que impede escalar: a foto em `storage/users`, no disco de um único `nodeweb`. A segunda réplica dá 404 na imagem, e a saída é um volume compartilhado ou o S3.
Na minha Prova 2 a presença do chat já foi para o Redis, mas as imagens dos produtos ainda estão no `products-volume` de um `nodeweb` só.

4. Arquitetura, engenharia e os dois chapéus

A decisão: a fila entre a API e o worker. O `nodeweb` só faz `SyncElasticJob.dispatch()` na fila `sync-elastic`, e quem escreve no Elasticsearch é o `nodeworker`.
É arquitetural porque voltar atrás é caro: mexe nos entrypoints, no `docker-compose.yml`, no fluxo de erro e no que o usuário vê, já que a indexação é eventual.
Ela ganha escalabilidade (o pico vira fila, não erro, e escalo só os workers do `sync-elastic`) e manutenção (o Job é testado sozinho e tem nova tentativa), e paga em custo (mais um broker ligado) e em reversibilidade.
Engenharia é fazer o `createJob` bem, com o `handle` idempotente (`put` com o id do Postgres), a nova tentativa com limite e o ack no lugar certo. Arquitetura é decidir que existe essa fronteira assíncrona e que cada fila tem o seu container.
O PO perguntaria: "o cliente aceita o produto aparecer na busca 5 s depois?", "isso entra no MVP?" e "quanto custa por mês?".
O Tech Lead perguntaria: "se o Elasticsearch cair, o Job se perde?", "rodar duas vezes estraga algo?" e "vejo a fila crescendo no Grafana?".

5. IA: codar menos e saber mais

Discordo que a IA vai nivelar o conhecimento: ela devolve o que você pede, e o que você pede depende do que você sabe.
"Faz um chat" devolve um Socket.IO com mensagens num array em memória, sem JWT no handshake, sem conferir a sala e salvando no banco dentro do Event: funciona numa aba e quebra com 3 réplicas.
"Crie o Event `chat:message` no padrão do `createEvent`, sem estado em memória, conferindo a N×N antes do `join`, publicando no exchange `notifications` e despachando o `SaveMessageJob` na fila `save-message`" devolve algo que cabe na arquitetura. Mas só pede assim quem já entendeu fanout, fila dinâmica e réplicas.
Eu deixaria a IA escrever os Controllers finos, as migrations, os formulários React com os 3 estados, os tipos e o boilerplate do Dockerfile.
Faria eu mesmo a spec (entidades, N×N, o que fica fora do MVP), as decisões (as duas redes, o que vai para a fila, onde fica o estado) e a revisão do que é segurança: o `AuthMiddleware`, o id vindo só do token e o upload.
A ironia da automação diz que, quanto mais delego, menos sei, e sobra para mim o resíduo difícil, como o Job perdido porque o Elasticsearch ainda não estava pronto. Por isso sigo lendo log, rodando `docker network inspect` e testando porta na mão, para não virar só "proxy" da IA.
