import sharp from 'sharp'
import { createJob } from '../../utils/job.js'
import rabbit from '../../database/connections/rabbit.js'

const RESULTS_EXCHANGE = 'results'
const THUMB_MAX_WIDTH = 320
const THUMB_QUALITY = 80
const DATA_URL_PREFIX = /^data:image\/[a-zA-Z0-9.+-]+;base64,/

export default createJob({
    name: 'ProcessChatImageJob',
    handle: async ({ name, room, filename, data }) => {
        const rawBase64 = String(data ?? '').replace(DATA_URL_PREFIX, '')
        const inputBuffer = Buffer.from(rawBase64, 'base64')
        const thumbBuffer = await sharp(inputBuffer)
            .resize({ width: THUMB_MAX_WIDTH, withoutEnlargement: true })
            .webp({ quality: THUMB_QUALITY })
            .toBuffer()

        const thumb = `data:image/webp;base64,${thumbBuffer.toString('base64')}`
        await rabbit.notify(RESULTS_EXCHANGE, 'chat:image', {
            name,
            room,
            filename,
            thumb,
            sentAt: Date.now()
        })
        console.log(`[images] ${filename} (${room}) -> miniatura ${Math.round(thumbBuffer.length / 1024)} KB`)
    }
})
