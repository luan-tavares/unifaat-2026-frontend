Nome: Nicolas de Jesus Silva
RA: 6325171
GitHub: https://github.com/NxcolasDev

## Fluxo do chat

Cada socket entra em `geral` ou `dev`. O websocket recebe eventos pelo RabbitMQ e encaminha o payload somente à sala. O evento de imagem valida os dados e publica um job na fila `images`. O worker usa Sharp para redimensionar a imagem e avisa a sala pelo exchange `results`.

## Conexão RabbitMQ

O `dispatch` consulta `rabbit.isConnected()` antes de abrir a conexão e só a fecha se a abriu. O websocket mantém as assinaturas de mensagens e resultados nessa conexão compartilhada. Fechá-la após publicar o job também encerraria essas assinaturas.
