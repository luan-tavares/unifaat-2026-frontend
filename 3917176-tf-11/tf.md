Nome: Samuel Oliveira
RA: 3917176
GitHub: https://github.com/samukkax

Invalidação no worker: A invalidação precisa ficar no SaveMessageJob (worker da fila save-message) porque o ChatMessageEvent apenas distribui a mensagem no WebSocket e enfileira o job de forma assíncrona — naquele instante o dado ainda não foi gravado no Postgres. Se o ChatMessageEvent apagasse report:chat-recent e report:chat-ranking antes da persistência, qualquer GET que chegasse nesse intervalo (race condition) leria o banco ainda desatualizado e regravaria o dado velho no Redis por mais 60 s. Além disso, se o worker falhasse ao gravar, o cache teria sido invalidado à toa. Invalidar logo após o MessageModel.create garante que o próximo MISS já traga a mensagem salva.

Redes do exporter: O nginx-exporter-container entra nas duas redes — edge-network e data-network — atuando como ponte, sem expor nenhuma porta no host. Ele precisa da edge-network para alcançar o nginx_host na porta interna 8081 (/stub_status), já que o Nginx fica isolado na borda, e precisa da data-network (com alias nginx_exporter_host) para o Prometheus coletar http://nginx_exporter_host:9113/metrics sem expor serviços de dados na borda.

O que o stub_status mede: O stub_status mede o tráfego na porta de entrada do servidor (o Nginx inteiro): conexões ativas/abertas (inclusive túneis WebSocket), leitura/escrita/keep-alive e o volume total de requisições HTTP recebidas. Isso cobre tudo o que nem chega ao /metrics do nodeweb — arquivos estáticos servidos direto de /var/www (HTML, CSS, JS, imagens), conexões de /socket.io/ encaminhadas ao nodewebsocket e requisições barradas na borda (como os 404 de /metrics e /stub_status ou erros 502/504 se o Node cair).
