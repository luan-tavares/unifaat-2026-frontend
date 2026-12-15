import { createEvent } from '../../../utils/event.js'
import { resolveRoom } from '../../../utils/chatRooms.js'
import ProcessChatImageJob from '../../Jobs/ProcessChatImageJob.js'

const IMAGES_QUEUE = 'images'
const MAX_IMAGE_BYTES = 500 * 1024
const MAX_FILENAME_LENGTH = 120
const DATA_URL_PREFIX = /^data:image\/[a-zA-Z0-9.+-]+;base64,/

export default createEvent({
    name: 'chat:image',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? context.socket.data.name ?? '').trim()
        const data = String(payload?.data ?? '')
        if (!name || !DATA_URL_PREFIX.test(data)) {
            return
        }

        const base64Body = data.replace(DATA_URL_PREFIX, '')
        if (Buffer.byteLength(base64Body, 'base64') > MAX_IMAGE_BYTES) {
            return
        }

        const room = resolveRoom(payload?.room ?? context.socket.data.room)
        const filename = String(payload?.filename ?? 'imagem').trim().slice(0, MAX_FILENAME_LENGTH)
        await ProcessChatImageJob.dispatch(IMAGES_QUEUE, { name, room, filename, data })
    }
})
