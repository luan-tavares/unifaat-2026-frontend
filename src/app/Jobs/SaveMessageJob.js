import { createJob } from '../../utils/job.js'
import redis from '../../database/connections/redis.js'
import MessageModel from '../Models/MessageModel.js'

const CACHE_KEY_RECENT = 'report:chat-recent'
const CACHE_KEY_RANKING = 'report:chat-ranking'

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * e entrega este job a um worker, que grava no Postgres (ip, name, message, date) fora do túnel.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload

        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })

        console.log(`Mensagem de ${name} (${ip}) salva no Postgres`)

        try {
            await redis.del([CACHE_KEY_RECENT, CACHE_KEY_RANKING])
        } catch (error) {
            console.error('Não consegui invalidar o cache do chat:', error.message)
        }
    }
})
