import { Command } from 'commander'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import loadEvents from './utils/loadEvents.js'
import { createPresence } from './utils/presence.js'
import rabbit from './database/connections/rabbit.js'

const MAX_HTTP_BUFFER_SIZE = 2 * 1024 * 1024
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const program = new Command()
program
    .name('websocket')
    .description('Servidor WebSocket: segura conexões e distribui eventos pelo RabbitMQ')
    .option('--exchange <exchange>', 'Exchange fanout de notificações do chat')
    .option('--results <results>', 'Exchange fanout de resultados dos workers')
    .option('--port <port>', 'Porta do servidor WebSocket')
    .parse(process.argv)

const options = program.opts()
const exchange = options.exchange || 'notifications'
const resultsExchange = options.results || 'results'
const port = Number(options.port || 3001)
const events = await loadEvents(path.join(__dirname, 'app', 'Events'))

if (Object.keys(events).length === 0) {
    console.warn('Atenção: nenhum Event registrado em app/Events')
}

const httpServer = createServer()
const io = new Server(httpServer, { serveClient: false, maxHttpBufferSize: MAX_HTTP_BUFFER_SIZE })
await rabbit.connect()

const notify = (event, payload) => rabbit.notify(exchange, event, payload)
const presence = createPresence({ io, notify })

io.on('connection', (socket) => {
    console.log(`Cliente conectado: ${socket.id}`)
    socket.emit('presence:list', presence.list())
    for (const event of Object.values(events)) {
        socket.on(event.name, (payload) => {
            event.handle(payload, { socket, notify, presence }).catch((error) => {
                console.error(`Erro no Event ${event.name}:`, error)
            })
        })
    }
    socket.on('disconnect', () => {
        console.log(`Cliente saiu: ${socket.id}`)
        presence.publish().catch((error) => console.error('Erro ao publicar a presença:', error))
    })
})

const deliver = (event, payload) => {
    if (event === 'presence:instance') {
        presence.receive(payload)
        return
    }
    if (payload?.room) {
        io.to(payload.room).emit(event, payload)
        return
    }
    io.emit(event, payload)
}

await rabbit.subscribe(exchange, deliver)
await rabbit.subscribe(resultsExchange, deliver)

const shutdown = async () => {
    console.log('\nEncerrando websocket...')
    io.close()
    await rabbit.close()
    process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
httpServer.listen(port, () => {
    console.log(`Websocket na porta ${port}. Exchanges: ${exchange}, ${resultsExchange}`)
})
