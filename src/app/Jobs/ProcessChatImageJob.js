import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import rabbit from '../../database/connections/rabbit.js'
import { createJob } from '../../utils/job.js'

export default createJob({
    name: 'ProcessChatImageJob',
    handle: async ({ name, room, userId, filename, data }) => {
        const encoded = data.slice(data.indexOf(',') + 1)
        const image = await sharp(Buffer.from(encoded, 'base64'), { limitInputPixels: 20_000_000 })
            .rotate()
            .resize(320, 240, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 78 })
            .toBuffer()
        const thumb = `data:image/webp;base64,${image.toString('base64')}`
        await rabbit.notify('results', 'chat:image', { id: randomUUID(), name, room, userId, filename, thumb, sentAt: Date.now() })
    }
})
