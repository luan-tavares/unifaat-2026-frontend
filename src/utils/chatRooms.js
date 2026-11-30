/**
 * Salas do chat (TF10). Fica em utils (e não em app/Events) porque não é um Event:
 * os Events de chat só importam a lista para validar a sala que chegou no payload.
 */
export const CHAT_ROOMS = ['geral', 'dev']

export const DEFAULT_CHAT_ROOM = 'geral'

/** Devolve a sala do payload se ela existir; senão, null (o Event ignora o pedido). */
export function roomOf(payload) {
    const room = String(payload?.room ?? '').trim()

    if (!CHAT_ROOMS.includes(room)) {
        return null
    }

    return room
}
