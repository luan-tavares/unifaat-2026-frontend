import { createJob } from '../../utils/job.js'
import MessageModel from '../Models/MessageModel.js'
import redis from '../../database/connections/redis.js'

const RECENT_CACHE_KEY = 'report:chat-recent'
const RANKING_CACHE_KEY = 'report:chat-ranking'

export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload
        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })
        await Promise.all([
            redis.del(RECENT_CACHE_KEY),
            redis.del(RANKING_CACHE_KEY)
        ])
        console.log(`Mensagem de ${name} (${ip}) salva no Postgres e cache invalidado`)
    }
})
