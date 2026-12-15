import { createEvent } from '../../../utils/event.js'
import { resolveRoom } from '../../../utils/chatRooms.js'

const MAX_TEXT_LENGTH = 500

export default createEvent({
    name: 'chat:message',
    handle: async (payload, context) => {
        const text = String(payload?.text ?? '').trim()
        if (!text) {
            return
        }

        const name = String(payload?.name ?? context.socket.data.name ?? '').trim() || 'anônimo'
        const room = resolveRoom(payload?.room ?? context.socket.data.room)

        await context.notify('chat:message', {
            name,
            room,
            text: text.slice(0, MAX_TEXT_LENGTH),
            sentAt: Date.now()
        })
    }
})
