import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'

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

        await context.notify('chat:joined', { name, room, sentAt: Date.now() })
    }
})
