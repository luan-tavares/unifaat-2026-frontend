import redis from '../../database/connections/redis.js'

export const RANKING_CACHE_KEY = 'report:chat-ranking'
export const RECENT_CACHE_KEY = 'report:chat-recent'

export function invalidateChatReports() {
    return redis.del([RANKING_CACHE_KEY, RECENT_CACHE_KEY])
}
