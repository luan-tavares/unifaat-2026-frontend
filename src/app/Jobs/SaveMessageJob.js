import { createJob } from '../../utils/job.js'
import MessageModel from '../Models/MessageModel.js'
import redis from '../../database/connections/redis.js'

// Caches que dependem da tabela messages: ficam velhos assim que uma mensagem nova é gravada
const STALE_CACHE_KEYS = ['report:chat-recent', 'report:chat-ranking']

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * e entrega este job a um worker, que grava no Postgres (ip, name, message, date) fora do túnel.
 * Depois de gravar, invalida os caches do chat: o próximo GET é MISS e já traz a mensagem nova, sem esperar o TTL.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload

        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })

        await Promise.all(STALE_CACHE_KEYS.map((key) => redis.del(key)))

        console.log(`Mensagem de ${name} (${ip}) salva no Postgres; cache do chat invalidado`)
    }
})
