import redis from '../../../database/connections/redis.js'
import RecentMessagesService from '../../Services/RecentMessagesService.js'
import { cacheRequests } from '../../../utils/metrics.js'

const CACHE_KEY = 'report:chat-recent'
const CACHE_TTL_SECONDS = 60
const CACHE_FLAG_KEY = 'cache:ativo'
const METRIC_ENDPOINT = 'mensagens-recentes'
const RECENT_LIMIT = 10

export default async function RecentMessagesController(request, response) {
    try {
        const isCacheOn = (await redis.get(CACHE_FLAG_KEY)) === '1'

        if (isCacheOn) {
            const cached = await redis.get(CACHE_KEY)

            if (cached) {
                cacheRequests.inc({ result: 'hit', endpoint: METRIC_ENDPOINT })
                response.set('X-Cache', 'HIT')
                return response.json(JSON.parse(cached))
            }
        }

        const messages = await RecentMessagesService.recent(RECENT_LIMIT)

        if (isCacheOn) {
            await redis.set(CACHE_KEY, JSON.stringify(messages), CACHE_TTL_SECONDS)
        }

        cacheRequests.inc({ result: 'miss', endpoint: METRIC_ENDPOINT })
        response.set('X-Cache', 'MISS')
        return response.json(messages)
    } catch (error) {
        console.error(error)

        return response.status(500).json({
            error: 'Internal server error'
        })
    }
}
