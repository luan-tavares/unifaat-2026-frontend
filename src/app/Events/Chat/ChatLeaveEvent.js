import { createEvent } from '../../../utils/event.js'
import { VALID_ROOMS } from '../../../utils/chatRooms.js'

export default createEvent({
    name: 'chat:leave',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? context.socket.data.name ?? '').trim()
        const room = String(payload?.room ?? context.socket.data.room ?? '').trim().toLowerCase()

        if (!name || !VALID_ROOMS.includes(room)) {
            return
        }

        await context.socket.leave(room)
        if (context.socket.data.room === room) {
            context.socket.data.room = null
        }

        await context.notify('chat:left', { name, room, sentAt: Date.now() })
    }
})
