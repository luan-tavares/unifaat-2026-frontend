import { createJob } from '../../utils/job.js'
import MessageModel from '../Models/MessageModel.js'
import redis from '../../database/connections/redis.js'

// TF11: chaves de cache que dependem da tabela messages (mesmos nomes do RecentMessagesController e do ReportController)
const RECENT_CACHE_KEY = 'report:chat-recent'
const RANKING_CACHE_KEY = 'report:chat-ranking'

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * e entrega este job a um worker, que grava no Postgres (ip, name, message, date) fora do túnel.
 * TF11: logo depois de gravar, invalida os caches que dependem das mensagens (redis.del): o próximo GET já é MISS.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload

        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })

        console.log(`Mensagem de ${name} (${ip}) salva no Postgres`)

        // Quem grava é quem sabe que o dado mudou: apaga as chaves para não servir cache velho até o TTL
        try {
            await redis.del(RECENT_CACHE_KEY)
            await redis.del(RANKING_CACHE_KEY)
        } catch (error) {
            // A mensagem já está salva: sem Redis, o cache só fica velho até o TTL (não desfaz a gravação)
            console.error('Não foi possível invalidar o cache das mensagens:', error)
        }
    }
})
