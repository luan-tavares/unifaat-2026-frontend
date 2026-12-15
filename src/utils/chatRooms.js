export const VALID_ROOMS = ['geral', 'dev']
export const DEFAULT_ROOM = 'geral'

export function resolveRoom(room) {
    const clean = String(room ?? '').trim().toLowerCase()
    if (VALID_ROOMS.includes(clean)) {
        return clean
    }
    return DEFAULT_ROOM
}
