Nome: Matheus de Paula
RA: 6325065
GitHub: https://github.com/mtmaciel1

Armadilha do dispatch: o dispatch do createJob abre a conexão com o RabbitMQ, publica o job e, no finally, chamava rabbit.close(). Num worker ou Command isso está certo, porque a conexão foi aberta só para aquele envio. Mas o módulo rabbit é um singleton: no servidor websocket a conexão já estava aberta (é ela que assina os exchanges notifications e results). O connect() reaproveitava essa conexão e o close() derrubava a conexão do próprio websocket, e o chat parava de receber eventos depois do primeiro Event que lançasse um job. A correção (em src/utils/job.js) é guardar const wasConnected = rabbit.isConnected() antes do connect() e, no finally, só fechar se !wasConnected: o dispatch fecha apenas a conexão que ele mesmo abriu.
