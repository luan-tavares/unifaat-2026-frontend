import { createEvent } from '../../../utils/event.js'
import { resolveRoom } from '../../../utils/chatRooms.js'

export default createEvent({
    name: 'chat:typing',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? context.socket.data.name ?? '').trim()
        if (!name) {
            return
        }

        const room = resolveRoom(payload?.room ?? context.socket.data.room)
        await context.notify('chat:typing', { name, room })
    }
})
