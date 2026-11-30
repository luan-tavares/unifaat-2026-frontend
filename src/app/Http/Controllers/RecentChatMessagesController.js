import redis from '../../../database/connections/redis.js'
import { RECENT_CACHE_KEY } from '../../Services/ChatReportCache.js'
import RecentChatMessagesService from '../../Services/RecentChatMessagesService.js'
import { cacheRequests } from '../../../utils/metrics.js'

const CACHE_TTL_SECONDS = 60
const ENDPOINT = 'chat_recent'

export default async function RecentChatMessagesController(request, response) {
    try {
        const isCacheOn = (await redis.get('cache:ativo')) === '1'

        if (isCacheOn) {
            const cached = await redis.get(RECENT_CACHE_KEY)

            if (cached !== null) {
                cacheRequests.inc({ result: 'hit', endpoint: ENDPOINT })
                response.set('X-Cache', 'HIT')
                return response.json(JSON.parse(cached))
            }
        }

        const messages = await RecentChatMessagesService.list()

        if (isCacheOn) {
            await redis.set(RECENT_CACHE_KEY, JSON.stringify(messages), CACHE_TTL_SECONDS)
        }

        cacheRequests.inc({ result: 'miss', endpoint: ENDPOINT })
        response.set('X-Cache', 'MISS')
        return response.json(messages)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: 'Internal server error' })
    }
}
