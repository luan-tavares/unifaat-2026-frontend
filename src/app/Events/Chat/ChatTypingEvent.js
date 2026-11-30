import { createEvent } from '../../../utils/event.js'
import { chatMember } from '../../../utils/chatRoom.js'

export default createEvent({
    name: 'chat:typing',
    handle: async (payload, context) => {
        const member = chatMember(context.socket, payload?.room)
        if (!member) return

        await context.notify('chat:typing', member)
    }
})
