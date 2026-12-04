import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'
import ProcessChatImageJob from '../../Jobs/ProcessChatImageJob.js'

const MAX_IMAGE_BYTES = 500 * 1024
const MAX_DATA_URL_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 100
const DATA_URL_PREFIX = /^data:image\/[a-z0-9.+-]+;base64,/i

export default createEvent({
    name: 'chat:image',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim().slice(0, 30)
        const room = roomOf(payload)
        const filename = String(payload?.filename ?? 'imagem').trim().slice(0, 100) || 'imagem'
        const data = String(payload?.data ?? '')

        if (!name || !room) {
            return
        }

        const isImage = DATA_URL_PREFIX.test(data)
        const isTooBig = data.length > MAX_DATA_URL_LENGTH

        if (!isImage || isTooBig) {
            context.socket.emit('chat:image-error', { filename, reason: isImage ? 'Imagem maior que 500 KB' : 'Arquivo não é imagem' })
            return
        }

        await ProcessChatImageJob.dispatch('images', { name, room, filename, data, sentAt: Date.now() })
    }
})
