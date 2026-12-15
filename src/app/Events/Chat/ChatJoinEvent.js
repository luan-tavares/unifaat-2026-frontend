import { createEvent } from '../../../utils/event.js'
import { resolveRoom } from '../../../utils/chatRooms.js'

const MAX_NAME_LENGTH = 30

export default createEvent({
    name: 'chat:join',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim().slice(0, MAX_NAME_LENGTH)
        if (!name) {
            return
        }

        const room = resolveRoom(payload?.room)
        context.socket.data.name = name
        context.socket.data.room = room

        await context.socket.join(room)
        await context.presence.publish()
        await context.notify('chat:joined', { name, room, sentAt: Date.now() })
    }
})
