import { createEvent } from '../../../utils/event.js'
import { roomOf } from '../../../utils/chatRooms.js'
import ProcessChatImageJob from '../../Jobs/ProcessChatImageJob.js'

// 500 KB em base64 viram ~683 mil caracteres; a folga cobre o prefixo "data:image/...;base64,"
const MAX_IMAGE_BYTES = 500 * 1024
const MAX_DATA_URL_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 100

/**
 * Chat (TF10): o client manda uma imagem (chat:image) já lida pelo FileReader (dataURL em base64).
 * O Event NÃO processa nada: só valida e lança o job na fila images. Quem gera a miniatura é o worker
 * (nodeworker-images-container), que devolve o resultado pelo exchange results.
 */
export default createEvent({
    name: 'chat:image',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim().slice(0, 30)
        const room = roomOf(payload)
        const filename = String(payload?.filename ?? '').trim().slice(0, 120) || 'imagem'
        const data = String(payload?.data ?? '')

        if (!name || !room) {
            return
        }

        if (!data.startsWith('data:image/') || data.length > MAX_DATA_URL_LENGTH) {
            console.warn(`chat:image recusada (${name}): não é imagem ou passou de 500 KB`)
            return
        }

        // Só entrega à fila: o socket fica livre na hora, o trabalho pesado é do worker
        await ProcessChatImageJob.dispatch('images', { name, room, filename, data, sentAt: Date.now() })

        console.log(`chat:image de ${name} na sala ${room} enviada para a fila images (socket ${context.socket.id})`)
    }
})
