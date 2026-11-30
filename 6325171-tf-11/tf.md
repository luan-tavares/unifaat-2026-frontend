Nome: Nicolas de Jesus Silva
RA: 6325171
GitHub: https://github.com/NxcolasDev

## Invalidação

O worker apaga as chaves depois que o INSERT termina. O `ChatMessageEvent` apenas publica e coloca a gravação na fila. Se a invalidação acontecesse no evento, uma leitura antes do INSERT poderia preencher o cache novamente com dados antigos.

## Redes

O exporter está nas redes `edge-network` e `data-network`. Pela primeira ele alcança a porta interna de status do Nginx. Pela segunda o Prometheus coleta o exporter. A porta interna do Nginx e a porta do exporter ficam dentro do Docker.

## Métricas

O `stub_status` mede conexões ativas e o contador de requisições recebidas pelo Nginx. Isso inclui arquivos estáticos e outras requisições que não chegam ao Node. As métricas do `nodeweb` continuam medindo o processo e as rotas que ele atende.
