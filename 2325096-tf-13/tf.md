Nome: Eloísa Brandão
RA: 2325096
GitHub: https://github.com/brandelas

1. Do docker-compose para a nuvem

Eu escolhi quatro peças do docker-compose.yml. O nginx-container, que serve os estáticos do Vite pelo
public-volume, viraria S3 + CloudFront: a equipe deixa de manter um servidor Nginx, o default.conf e as
atualizações dele, e ainda ganha cache nas bordas. O nodeweb-container e o nodewebsocket-container iriam
para o ECS com Fargate: a gente entrega a imagem (que ficaria no ECR) e deixa de cuidar de máquina,
sistema operacional e de subir réplica na mão. O postgres-container viraria RDS: backup, failover e patch
do Postgres passam a ser do provedor, e o postgres-volume deixa de ser problema nosso. O rabbitmq-container
viraria Amazon MQ, então não operamos mais o broker nem o painel da porta 15672. O que continua sendo
nossa responsabilidade é quem pode acessar cada peça: o Security Group do RDS, as senhas e o JWT_SECRET
(que sairiam do .env para o Secrets Manager). Se eu abrir o banco para a internet, o RDS não me salva.

2. Fronteira e dados

Na nuvem eu criaria uma VPC com sub-redes públicas e privadas. A edge-network vira a sub-rede pública, com
só o balanceador (ALB), e o CloudFront entrega os estáticos que hoje são do nginx-container. O nodeweb e o
nodewebsocket, que no compose estão nas duas redes e fazem a ponte, ficam numa sub-rede privada com um
Security Group que só aceita o SG do ALB. A data-network vira as sub-redes privadas dos dados (RDS,
ElastiCache, Amazon MQ, OpenSearch), sem rota da internet, e o SG do RDS aceita a 5432 só do SG da aplicação
e dos workers (nodeworker, nodeworkersavemessage, nodemcp); nem o ALB fala com o banco. Mesmo com senha forte
o banco não pode ser público: a senha pode vazar num .env, o Postgres pode ter uma falha e a porta aberta
recebe força bruta o dia todo. Hoje o postgres-container publica "${POSTGRES_PORT}:5432" para o
desenvolvimento, e isso não pode ir para a nuvem.

3. O estado que impede escalar

O ChatMessageEvent (chat:message) guarda as perguntas ao @ia no Map askedByIp, e o isOverLimit bloqueia acima
de 10 por minuto. Com 3 réplicas do nodewebsocket-container, cada processo tem o seu Map e o mesmo IP chega a
30 perguntas por minuto. Cada uma vira um AskAssistantJob na fila assistant e uma chamada ao Bedrock, então o
custo pode triplicar sem aviso, e o contador ainda zera quando o container reinicia. Eu tiraria o contador da
memória e colocaria no Redis (redis-container, ElastiCache na nuvem): INCR na chave do IP e, quando der 1, um
EXPIRE de 60 segundos. O INCR é atômico, então as 3 réplicas contam no mesmo lugar sem se atropelar, e o TTL
limpa sozinho; o Redis já está na data-network, só faltaria passar o REDIS_HOST para o websocket. Outro estado
que impede escalar é o UploadImageController, que salva a foto em storage/users no disco do nodeweb: a outra
réplica não enxerga o arquivo, e no Fargate o disco some. A saída seria o S3.

4. Arquitetura, engenharia e os dois chapéus

Escolhi a decisão de o websocket não gravar no banco: o ChatMessageEvent publica no exchange notifications e
despacha o SaveMessageJob na fila save-message, que o nodeworkersavemessage-container grava no Postgres. É
arquitetural porque define quem fala com quem (o nodewebsocket-container nem tem as variáveis do Postgres), e
desfazer mexeria no Event, no compose, nas redes e no padrão que o AskAssistantJob também segue. Ganha
escalabilidade (o pico vira fila e escalo só o worker) e segurança (o túnel não alcança o banco), e paga em
custo (mais um container e o RabbitMQ) e manutenção (a mensagem aparece antes de estar salva). Engenharia é o
como: o createJob, o MessageModel.create, o slice(0, 500); arquitetura é existir a fila e essa fronteira. O PO
perguntaria: se o worker cair, o histórico e o ranking somem? Quanto atraso o relatório aceita? O Tech Lead:
o _worker.js só faz console.error quando o job falha, então perdemos a mensagem? Precisa de retry? Como
medimos o tamanho da fila?

5. IA: codar menos e saber mais

Eu acho que a IA sozinha não nivela o conhecimento: depende de como cada pessoa usa. Tem quem use a IA como
pilar, deixando ela pensar no lugar, e tem quem use como auxílio; só no segundo caso ela soma. Eu acredito no
potencial dela, mas sabendo usar. Se eu peço "faz um chat", recebo um chat qualquer, talvez com um Map em
memória como o askedByIp; se eu peço "crie um Event no padrão do createEvent, sem estado, que funcione com 3
réplicas do websocket, com o contador no Redis e TTL", recebo o que o projeto precisa, mas só sei pedir isso
porque entendi o problema. No TF12, com o Copilot, a description vaga e a completa deram o mesmo resultado nas
perguntas do chat, e o agente às vezes escolhia a ferramenta errada (pesquisar_wikipedia para "capital da
França"): quem não revisa nem percebe. Eu deixaria a IA escrever o repetitivo, como um Controller de CRUD ou
um Job simples, mas a spec, a revisão e a decisão de onde fica o estado são minhas. E a ironia da automação me
lembra que, se eu parar de fazer terminal, Docker e Git na mão, perco a base que preciso para corrigir a IA.
