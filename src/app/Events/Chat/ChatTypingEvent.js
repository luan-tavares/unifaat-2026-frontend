import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'

/**
 * Chat (TF10): "fulano está digitando…" (chat:typing).
 * Não grava nada e não processa nada: só publica no exchange; o _websocket.js entrega para quem está na sala.
 * Quem limita a frequência (no máximo 1 vez a cada ~1,5 s) é o client.
 */
export default createEvent({
    name: 'chat:typing',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim().slice(0, 30)
        const room = roomOf(payload)

        if (!name || !room) {
            return
        }

        await context.notify('chat:typing', { name, room })
    }
})
