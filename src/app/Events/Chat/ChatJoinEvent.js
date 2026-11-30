import { randomUUID } from 'node:crypto'
import { createEvent } from '../../../utils/event.js'
import { isChatRoom } from '../../../utils/chatRoom.js'

export default createEvent({
    name: 'chat:join',
    handle: async (payload, { socket, notify, presence }) => {
        const name = String(payload?.name ?? '').trim().slice(0, 30)
        const room = payload?.room
        if (!name || !isChatRoom(room) || socket.data.room === room) return

        const previous = socket.data.room
        if (previous) await socket.leave(previous)
        socket.data.name = name
        socket.data.room = room
        await socket.join(room)
        await presence.publish()
        await notify('chat:joined', { id: randomUUID(), userId: socket.id, name, room, sentAt: Date.now() })
    }
})
