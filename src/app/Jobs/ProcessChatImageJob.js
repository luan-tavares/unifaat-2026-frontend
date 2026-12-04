import { createJob } from '../../utils/job.js'
import rabbit from '../../database/connections/rabbit.js'
import { sleep } from '../../utils/sleep.js'

const RESULTS_EXCHANGE = 'results'
const THUMB_WIDTH = 320
const FALLBACK_DELAY_SECONDS = 3

async function thumbnailOf(data) {
    const base64 = data.slice(data.indexOf(',') + 1)
    const input = Buffer.from(base64, 'base64')

    try {
        const { default: sharp } = await import('sharp')
        const output = await sharp(input)
            .rotate()
            .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
            .jpeg({ quality: 70 })
            .toBuffer()

        return `data:image/jpeg;base64,${output.toString('base64')}`
    } catch (error) {
        console.warn(`sharp indisponível (${error.message}); simulando ${FALLBACK_DELAY_SECONDS}s de processamento`)
        await sleep(FALLBACK_DELAY_SECONDS)

        return data
    }
}

export default createJob({
    name: 'ProcessChatImageJob',
    handle: async (payload) => {
        const { name, room, filename, data, sentAt } = payload
        const thumb = await thumbnailOf(data)

        await rabbit.notify(RESULTS_EXCHANGE, 'chat:image', { name, room, filename, thumb, sentAt: sentAt || Date.now() })

        console.log(`Imagem ${filename} de ${name} processada (sala ${room})`)
    }
})
