import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'

/**
 * Chat: o client entra numa sala e diz o nome (chat:join), logo depois de o túnel abrir ou ao trocar de sala.
 * O nome fica no próprio socket (socket.data), o socket entra na sala (socket.join), a presença é publicada
 * para as outras réplicas e a sala é avisada (chat:joined, com room).
 */
export default createEvent({
    name: 'chat:join',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim().slice(0, 30)
        const room = roomOf(payload)

        if (!name || !room) {
            return
        }

        context.socket.data.name = name
        context.socket.data.room = room
        context.socket.join(room)

        await context.presence.publish()

        // "fulano entrou na sala": vai pelo exchange (com room), então chega a quem está na sala em qualquer réplica
        await context.notify('chat:joined', { name, room, sentAt: Date.now() })
    }
})
