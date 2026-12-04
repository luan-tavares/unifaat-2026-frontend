export const CHAT_ROOMS = ['geral', 'dev']
export const DEFAULT_ROOM = 'geral'

export function roomOf(payload) {
    const room = String(payload?.room ?? '').trim()

    if (!CHAT_ROOMS.includes(room)) {
        return null
    }

    return room
}
