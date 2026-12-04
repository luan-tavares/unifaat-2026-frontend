import { createEvent } from '../../../utils/event.js'
import { ipOf } from '../../../utils/presence.js'
import { roomOf } from '../../../utils/chatRooms.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'
import AskAssistantJob, { BOT_NAME } from '../../Jobs/AskAssistantJob.js'

const ASSISTANT_PREFIX = '@ia '
const LIMIT_PER_MINUTE = 10
const ONE_MINUTE_MS = 60000

// Cada pergunta ao @ia gasta no Bedrock: limite simples por IP, em memória
const askedByIp = new Map()

function isOverLimit(ip) {
    const now = Date.now()
    const recent = (askedByIp.get(ip) || []).filter((time) => now - time < ONE_MINUTE_MS)

    recent.push(now)
    askedByIp.set(ip, recent)

    return recent.length > LIMIT_PER_MINUTE
}

/**
 * chat:message { name, text, room }: publica no exchange com a sala (o _websocket.js entrega só para ela),
 * grava pelo SaveMessageJob e, se começar com "@ia ", dispara o AskAssistantJob.
 */
export default createEvent({
    name: 'chat:message',
    handle: async (payload, context) => {
        const text = String(payload?.text ?? '').trim()
        const room = roomOf(payload)

        if (!text || !room) {
            return
        }

        const name = String(payload?.name ?? '').trim() || 'anônimo'

        if (name.toLowerCase() === BOT_NAME.toLowerCase()) {
            return
        }

        const message = text.slice(0, 500)
        const sentAt = Date.now()
        const ip = ipOf(context.socket)

        await context.notify('chat:message', { name, room, text: message, sentAt })

        await SaveMessageJob.dispatch('save-message', { ip, name, message, sentAt })

        if (!message.toLowerCase().startsWith(ASSISTANT_PREFIX)) {
            return
        }

        const question = message.slice(ASSISTANT_PREFIX.length).trim()

        if (!question) {
            return
        }

        if (isOverLimit(ip)) {
            await context.notify('chat:message', { name: BOT_NAME, room, text: `@${name} muitas perguntas seguidas, espere um minuto.`, sentAt: Date.now() })
            return
        }

        await AskAssistantJob.dispatch('assistant', { name, room, question })
    }
})