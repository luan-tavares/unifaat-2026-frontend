Nome: Matheus de Paula
RA: 6325065
GitHub: https://github.com/mtmaciel1

Invalidação no worker: quem sabe que o dado mudou é quem grava no banco, e quem grava é o worker da fila `save-message` (`SaveMessageJob`), não o `ChatMessageEvent`. O Event só publica a mensagem no exchange e lança o job; nesse momento a mensagem ainda NÃO está no Postgres. Se o Event apagasse a chave, um `GET /api/mensagens/recentes` que chegasse entre o `redis.del` e o `INSERT` do worker seria MISS, leria o banco ainda sem a mensagem nova e gravaria esse resultado velho no cache por 60 s (a invalidação teria sido inútil). E se o worker estivesse parado, a mensagem ficaria na fila, sem estar no banco, e o cache seria apagado à toa. Invalidando no worker, logo depois do `MessageModel.create`, a ordem é garantida: primeiro o dado muda, depois o cache sai; o próximo GET é MISS e já traz a mensagem. Também mantém o websocket só conectando e distribuindo (sem falar com o Redis).

Redes do exporter: o `nginxexporter-container` entra nas **duas** redes. Na `edge-network` porque é a única rede em que o Nginx está: é por ela que o exporter lê `http://nginx_host:8081/stub_status`. Na `data-network` porque o Prometheus só está nela: é por ela que o Prometheus busca (pull) `nginxexporter_host:9113/metrics`. É o mesmo papel de "ponte" que o `nodeweb` e o `nodewebsocket` já fazem. Ele não tem `ports:`: ninguém de fora precisa dele. O `stub_status` fica num `server` separado do Nginx, na porta 8081, que o compose não publica; na porta pública, `localhost:8080/stub_status` devolve 404 (e o server interno ainda só aceita IPs de redes privadas).

O que o stub_status mede: ele conta tudo o que chega ao **Nginx**, a porta de entrada de toda requisição, enquanto o `/metrics` do `nodeweb` só vê o que o Nginx repassou ao Node. Ficam de fora do Node e aparecem no `stub_status`: os arquivos estáticos do `public/` (JS, CSS, imagens, páginas `.html`, materiais de `/aulas`), os 404 que o próprio Nginx responde (`/metrics`, `/stub_status`), as conexões do túnel websocket do chat (`/socket.io/` vai para o `nodewebsocket`, não para o `nodeweb`) e requisições que falham antes de chegar ao Node. Além disso ele mede **conexões** (ativas, lendo, escrevendo, esperando em keep-alive; aceitas e tratadas), e não só requisições: dá para ver, por exemplo, quantos túneis websocket estão abertos agora, algo que o `nodeweb` não enxerga.

## O que foi feito

1. **Cache com invalidação**
   - `GET /api/mensagens/recentes` (`src/app/Http/Controllers/RecentMessagesController.js`): cache-aside no Redis, chave `report:chat-recent`, TTL de 60 s (constantes no topo), respeita `cache:ativo`, header `X-Cache: HIT/MISS`.
   - Consulta no Service `src/app/Services/RecentMessagesService.js` (10 últimas, por `date` desc).
   - `cache_requests_total` ganhou o label `endpoint` (`relatorio` e `mensagens-recentes`); o dashboard soma por `result`, então os painéis antigos continuam iguais.
   - `SaveMessageJob` apaga `report:chat-recent` e `report:chat-ranking` com `redis.del` depois de gravar.
2. **Nginx no Prometheus**
   - `docker/nginx/default.conf.template`: `location = /stub_status { return 404; }` no server público e um server interno na porta 8081 com `stub_status;`.
   - `docker-compose.yml`: alias `nginx_host` no Nginx e o serviço `nginxexporter-container` (`nginx/nginx-prometheus-exporter:1.5.1`, sem `ports:`).
   - `docker/prometheus/prometheus.yml`: `job_name: nginx` → `nginxexporter_host:9113`.
   - Grafana (`cache-observabilidade.json`): linha "Nginx" com os painéis **conexões ativas** (`nginx_connections_active`, mais lendo/escrevendo/esperando) e **requisições por segundo** (`rate(nginx_http_requests_total[1m])`, comparado com o req/s do `nodeweb`).

Testes feitos: 1º GET = MISS, 2º = HIT; mensagem no chat → próximo GET = MISS antes dos 60 s; cache desligado = sempre MISS; `localhost:8080/stub_status` = 404; targets `nginx` e `nodeweb` UP no Prometheus.
