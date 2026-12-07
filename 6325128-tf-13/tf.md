Nome: Felipe Damasceno
RA: 6325128
GitHub: https://github.com/FelipeDesda

1. Do docker-compose para a nuvem

- Eu levaria `nodeworkerassistant-container` (entrypoint `_worker.js --queue assistant`) para tarefas no ECS com Fargate; a AWS opera os servidores, mas eu ainda cuido do código do worker e de quantas réplicas preciso.
- `postgres-container` seria Amazon RDS for PostgreSQL: a AWS cuida da infraestrutura do banco, patches e backups configurados, em vez de eu manter o container e o volume.
- `redis-container` viraria ElastiCache for Redis; a AWS opera os nós e a disponibilidade configurada, e eu deixo de administrar a instância Redis no Compose.
- `rabbitmq-container` seria Amazon MQ for RabbitMQ; a AWS mantém o broker, enquanto eu continuo definindo as filas `assistant` e `save-message` e como os consumers as processam.
- Mesmo gerenciados, continuam comigo o schema e as migrações do Postgres, a política de acesso por Security Groups e a lógica/retenção dos dados.

2. Fronteira e dados

- Eu colocaria tudo numa VPC: `edge-network` vira a fronteira de entrada e aplicação, e `data-network` vira sub-redes privadas de dados; não são duas VPCs isoladas.
- O load balancer público aceita HTTPS da internet e encaminha só para `nodeweb-container` (porta 3000) e `nodewebsocket-container` (3001) em sub-redes privadas.
- `nodeweb-container` e os workers só poderiam abrir conexões necessárias aos Security Groups do Postgres (5432), Redis (6379) e RabbitMQ (5672).
- O Security Group do banco aceitaria entrada apenas do grupo da aplicação/worker na porta 5432; nem o load balancer nem a internet teriam acesso direto.
- As sub-redes de dados não teriam rota pública nem IP público para o banco, cache ou broker.
- Senha forte não elimina varredura, falhas no serviço ou roubo de credenciais; manter o banco privado reduz quem consegue sequer tentar alcançá-lo.

3. O estado que impede escalar

- No Event `chat:message`, `askedByIp` é um `Map` local ao processo: com três réplicas, existem três contadores independentes, não um limite global.
- Uma conexão WebSocket costuma continuar na réplica escolhida pelo nginx, mas reconexões ou várias conexões do mesmo IP podem repartir perguntas e permitir até dez por réplica.
- Eu guardaria a contagem por IP num Redis compartilhado (ElastiCache), com incremento atômico e expiração de 60 segundos, para todas as réplicas consultarem o mesmo limite.
- Isso mantém o `Event` sem depender da memória local e evita divergência entre réplicas; o Redis do projeto já existe, embora a operação atômica precise ser implementada.
- Outro estado local é o upload de avatar: `UploadImageController` grava em `storage/users`; numa réplica diferente, esse arquivo pode não existir.
- Em produção eu moveria esses arquivos para S3 (ou armazenamento compartilhado), guardando no Postgres apenas a referência, para qualquer réplica servi-los.

4. Arquitetura, engenharia e os dois chapéus

- Escolho separar o `Event` `chat:message` dos trabalhos demorados: ele publica `SaveMessageJob` na fila `save-message` e `AskAssistantJob` na fila `assistant`.
- `nodeworkersavemessage-container` e `nodeworkerassistant-container` rodam `_worker.js` com filas diferentes, então cada tipo de trabalho escala sem prender o websocket.
- Isso é arquitetural porque define uma fronteira assíncrona e contratos entre processos; voltar atrás exigiria mexer no Event, nos Jobs, nos deploys e no tratamento de falhas.
- A decisão troca mais custo e trabalho de operação do RabbitMQ, além de alguma latência/consistência eventual, por escalabilidade independente e isolamento de falhas.
- Engenharia é implementar o dispatch, consumo, retries, idempotência e métricas; arquitetura é decidir que o Event não grava nem espera a IA e quais filas separam essas responsabilidades.
- Como PO, eu perguntaria quanto demora a resposta, o que o usuário vê quando a fila atrasa e qual custo de operação cabe no produto.
- Como Tech Lead, eu perguntaria sobre volume, durabilidade, ack/retry/DLQ, idempotência, observabilidade e isolamento das credenciais do broker.

5. IA: codar menos e saber mais

- Eu discordo que a IA vá nivelar o conhecimento: ela reduz o custo de escrever código, mas não decide sozinha que comportamento precisa sobreviver à escala.
- Se eu pedir “faz um chat”, posso receber algo que guarda mensagens ou limites só na memória de um processo e falha quando o serviço ganha réplicas.
- Um pedido dirigido seria: “revise o Event `chat:message`; aplique o limite de `@ia` globalmente entre três réplicas, usando Redis compartilhado e expiração por IP”.
- Eu deixaria a IA gerar boilerplate, testes e a implementação inicial da operação Redis; eu escreveria a spec, escolheria a semântica do limite e revisaria concorrência, segurança e testes.
- Também verificaria que `AskAssistantJob` continua indo à fila `assistant` e não bloqueia o websocket enquanto chama Claude/Bedrock.
- A ironia da automação é que quanto mais eu delego a escrita, mais preciso entender o sistema para perceber quando a resposta parece correta, mas quebra em produção.
- Sem essa revisão, automatizar código pode automatizar também os meus próprios erros e a minha falta de entendimento.