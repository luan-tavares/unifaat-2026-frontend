import { randomUUID } from 'node:crypto'
import { createEvent } from '../../../utils/event.js'
import { chatMember } from '../../../utils/chatRoom.js'

export default createEvent({
    name: 'chat:leave',
    handle: async (payload, { socket, notify, presence }) => {
        const member = chatMember(socket, payload?.room)
        if (!member) return

        delete socket.data.name
        delete socket.data.room
        await socket.leave(member.room)
        await presence.publish()
        await notify('chat:left', { ...member, id: randomUUID(), sentAt: Date.now() })
    }
})
