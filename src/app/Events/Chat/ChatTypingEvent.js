import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'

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
