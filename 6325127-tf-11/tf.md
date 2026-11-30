Nome: Marcos Eduardo Dos Santos Sousa
RA: 6325127
GitHub: https://github.com/MarcosSantt

## O que foi feito

**1. Cache com invalidação**

- `GET /api/mensagens/recentes` (`RecentMessagesController`): as 10 últimas mensagens do chat, com cache-aside no Redis igual ao `ReportController`. A chave é `report:chat-recent`, o TTL é de 60 s, a flag `cache:ativo` é respeitada e a resposta traz o header `X-Cache: HIT|MISS`.
- A consulta fica no `RecentMessagesService` (`src/app/Services/`). O Controller só orquestra.
- O `cache_requests_total` ganhou o label `endpoint` (`relatorio` e `chat-recent`). Como os painéis antigos usam `sum(...)`, eles continuam somando tudo e nada quebrou.
- O `SaveMessageJob` (fila `save-message`), depois do `MessageModel.create`, faz `redis.del` em `report:chat-recent` e `report:chat-ranking`.

**2. Nginx no Prometheus**

- `default.conf.template`: `location = /stub_status` com `return 404` na porta publicada, e um `server` interno na porta **8081** (sem `ports:` no compose) com `stub_status;`.
- O template do nginx passou a ser **bind mount** no compose, assim dá para editar e reiniciar sem rebuild.
- Serviço `nginxexporter-container` (`nginx/nginx-prometheus-exporter`), lendo `http://nginx_host:8081/stub_status`, **sem `ports:`**.
- `job_name: nginx` no `prometheus.yml`, apontando para `nginxexporter_host:9113`.
- Painel novo no dashboard "Cache e Observabilidade": `nginx_connections_active` e `rate(nginx_http_requests_total[1m])`.

## Respostas

**Invalidação no worker:** quem sabe que o dado mudou é quem grava no banco, e quem grava é o worker da fila `save-message`. O `ChatMessageEvent` só publica a mensagem e entrega o job à fila. Nesse momento a mensagem **ainda não está no Postgres**. Se o Event apagasse a chave, um GET que chegasse entre o `del` e o `INSERT` do worker daria MISS, leria o banco **sem** a mensagem nova e gravaria no cache um dado velho por mais 60 s. Apagando depois do `create`, no worker, o próximo MISS com certeza já encontra a mensagem. Além disso, se a gravação falhar, o cache não é invalidado à toa, e qualquer outra porta que grave mensagens pelo mesmo Job também invalida.

**Redes do exporter:** o exporter entra nas **duas** redes, `edge-network` e `data-network`. O Nginx só está na `edge-network`, então para o exporter buscar o `stub_status` ele precisa estar na borda. O Prometheus só está na `data-network`, então para o Prometheus coletar o `/metrics` do exporter (pull) ele precisa estar na rede de dados. É o mesmo papel de "ponte" que o `nodeweb` já faz. A alternativa seria colocar o Prometheus na borda ou o Nginx nos dados, mas isso abriria caminho entre a borda e os bancos, que é justamente o que a separação das redes evita. O exporter não publica porta no host porque ninguém de fora precisa dele.

**O que o stub_status mede:** ele mede o tráfego **na porta de entrada**, ou seja, tudo que chega ao Nginx: conexões ativas (lendo, escrevendo e esperando em keep-alive), conexões aceitas e tratadas, e o total de requisições. Isso inclui o que **nunca chega ao Node**, como arquivos estáticos (`/assets`, JS e CSS do Vite, `/aulas`), o túnel WebSocket do `/socket.io/`, os 404 que o próprio Nginx responde (`/metrics`, `/stub_status`) e as conexões abertas em keep-alive. O `/metrics` do `nodeweb` só enxerga as requisições que passaram pelo proxy até o Express, com rota, status e latência. Se o Node cair ou ficar lento, o Nginx continua vendo a demanda real.
