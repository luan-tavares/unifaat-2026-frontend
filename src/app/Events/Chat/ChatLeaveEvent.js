import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'

export default createEvent({
    name: 'chat:leave',
    handle: async (payload, context) => {
        const room = roomOf(payload)

        if (!room) {
            return
        }

        const name = String(payload?.name ?? context.socket.data.name ?? '').trim().slice(0, 30) || 'anônimo'

        context.socket.leave(room)

        if (context.socket.data.room === room) {
            context.socket.data.room = null
        }

        await context.notify('chat:left', { name, room, sentAt: Date.now() })
    }
})
