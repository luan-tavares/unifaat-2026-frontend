import { randomUUID } from 'node:crypto'
import { createEvent } from '../../../utils/event.js'
import { chatMember } from '../../../utils/chatRoom.js'
import { ipOf } from '../../../utils/presence.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'

export default createEvent({
    name: 'chat:message',
    handle: async (payload, context) => {
        const text = typeof payload?.text === 'string' ? payload.text.trim().slice(0, 500) : ''
        const member = chatMember(context.socket, payload?.room)
        if (!text || !member) return

        const sentAt = Date.now()
        await context.notify('chat:message', { ...member, id: randomUUID(), text, sentAt })
        await SaveMessageJob.dispatch('save-message', { ip: ipOf(context.socket), name: member.name, message: text, sentAt })
    }
})
