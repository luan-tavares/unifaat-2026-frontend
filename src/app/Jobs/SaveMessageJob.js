import { createJob } from '../../utils/job.js'
import MessageModel from '../Models/MessageModel.js'
import redis from '../../database/connections/redis.js'

// Chaves de cache que dependem da tabela messages: apagadas quando entra uma mensagem nova
const INVALIDATED_CACHE_KEYS = ['report:chat-recent', 'report:chat-ranking']

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * e entrega este job a um worker, que grava no Postgres (ip, name, message, date) fora do túnel.
 * Depois de gravar, invalida o cache: o próximo GET já é MISS e traz a mensagem nova, sem esperar o TTL.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload

        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })

        await Promise.all(INVALIDATED_CACHE_KEYS.map((key) => redis.del(key)))

        console.log(`Mensagem de ${name} (${ip}) salva no Postgres; cache invalidado`)
    }
})
