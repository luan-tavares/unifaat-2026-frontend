import MessageModel from '../Models/MessageModel.js'

const DEFAULT_RECENT_LIMIT = 10

/**
 * Consultas de leitura sobre a tabela messages.
 * Fica no Service para manter o Controller fino e permitir reuso por outras portas de entrada.
 */
export default {
    async recent(limit = DEFAULT_RECENT_LIMIT) {
        const messages = await MessageModel.findAll({
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit,
            attributes: ['id', 'name', 'message', 'date']
        })

        return messages.map((message) => message.toJSON())
    }
}
