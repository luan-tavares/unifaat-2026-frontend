Nome: Samuel Oliveira
RA: 3917176
GitHub: https://github.com/samukkax

Armadilha do dispatch: o módulo `src/database/connections/rabbit.js` mantém uma única conexão e um único canal compartilhados por todo o processo (singleton). No `createJob` (`src/utils/job.js`), o bloco `finally` do `dispatch` chamava `await rabbit.close()` incondicionalmente ao terminar de publicar na fila. Quando esse método é executado em um processo pontual (como um Command), fechar a conexão faz sentido; porém, quando o `ChatImageEvent` chama `ProcessChatImageJob.dispatch()` de dentro do servidor WebSocket (`_websocket.js`), esse `finally` derruba a conexão ativa do RabbitMQ que o próprio WebSocket usa para escutar os exchanges e distribuir mensagens do chat. A correção foi verificar `const isAlreadyConnected = rabbit.isConnected()` antes de conectar e só executar `rabbit.connect()` e `rabbit.close()` quando a conexão não estava aberta previamente (ou seja, só fecha quem abriu).
