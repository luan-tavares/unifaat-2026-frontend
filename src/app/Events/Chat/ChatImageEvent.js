import { createEvent } from '../../../utils/event.js'
import { chatMember } from '../../../utils/chatRoom.js'
import ProcessChatImageJob from '../../Jobs/ProcessChatImageJob.js'

const MAX_BYTES = 500 * 1024
const DATA_URL = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,([A-Za-z0-9+/]+={0,2})$/

export default createEvent({
    name: 'chat:image',
    handle: async (payload, { socket }) => {
        const member = chatMember(socket, payload?.room)
        const { filename, data } = payload ?? {}
        if (!member || typeof filename !== 'string' || !filename.trim() || typeof data !== 'string') return
        if (data.length > Math.ceil(MAX_BYTES / 3) * 4 + 32) return
        const match = DATA_URL.exec(data)
        if (!match || Buffer.byteLength(match[1], 'base64') > MAX_BYTES) return

        await ProcessChatImageJob.dispatch('images', { ...member, filename: filename.trim().slice(0, 120), data }, { persistent: true })
    }
})
