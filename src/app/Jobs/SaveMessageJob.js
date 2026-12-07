import { createJob } from '../../utils/job.js'
import redis from '../../database/connections/redis.js'
import MessageModel from '../Models/MessageModel.js'

// Caches que dependem da tabela messages: mudou o dado, apaga a chave (o próximo GET já é MISS)
const CACHE_KEYS_TO_INVALIDATE = ['report:chat-recent', 'report:chat-ranking']

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * e entrega este job a um worker, que grava no Postgres (ip, name, message, date) fora do túnel.
 * Quem grava no banco é quem sabe que o dado mudou: por isso a invalidação do cache fica aqui, depois do create.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload

        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })

        await Promise.all(CACHE_KEYS_TO_INVALIDATE.map((key) => redis.del(key)))

        console.log(`Mensagem de ${name} (${ip}) salva no Postgres; caches invalidados`)
    }
})
