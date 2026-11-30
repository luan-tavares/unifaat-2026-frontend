import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'

/**
 * Chat (TF10): o client sai de uma sala (chat:leave), ao trocar de sala ou no botão "Sair da sala".
 * O socket sai da sala (socket.leave) e os outros da sala são avisados (chat:left, com room).
 */
export default createEvent({
    name: 'chat:leave',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim().slice(0, 30)
        const room = roomOf(payload)

        if (!name || !room) {
            return
        }

        context.socket.leave(room)

        if (context.socket.data.room === room) {
            context.socket.data.room = null
        }

        await context.notify('chat:left', { name, room, sentAt: Date.now() })
    }
})
