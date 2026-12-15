import redis from '../../../database/connections/redis.js'
import ChatMessageService from '../../Services/ChatMessageService.js'
import { cacheRequests } from '../../../utils/metrics.js'

const CACHE_KEY = 'report:chat-recent'
const CACHE_TTL_SECONDS = 60
const CACHE_FLAG_KEY = 'cache:ativo'
const CACHE_ENDPOINT = '/api/mensagens/recentes'
const RECENT_LIMIT = 10

/**
 * GET /api/mensagens/recentes: últimas 10 mensagens do chat com cache-aside no Redis.
 * Respeita a flag cache:ativo e é invalidado pelo SaveMessageJob ao gravar mensagem nova.
 */
export default async function RecentMessagesController(request, response) {
    try {
        const isCacheOn = (await redis.get(CACHE_FLAG_KEY)) === '1'

        if (isCacheOn) {
            const cached = await redis.get(CACHE_KEY)

            if (cached) {
                cacheRequests.inc({ result: 'hit', endpoint: CACHE_ENDPOINT })
                response.set('X-Cache', 'HIT')
                return response.json(JSON.parse(cached))
            }
        }

        const messages = await ChatMessageService.recent(RECENT_LIMIT)

        if (isCacheOn) {
            await redis.set(CACHE_KEY, JSON.stringify(messages), CACHE_TTL_SECONDS)
        }

        cacheRequests.inc({ result: 'miss', endpoint: CACHE_ENDPOINT })
        response.set('X-Cache', 'MISS')
        return response.json(messages)
    } catch (error) {
        console.error(error)

        return response.status(500).json({
            error: 'Internal server error'
        })
    }
}
