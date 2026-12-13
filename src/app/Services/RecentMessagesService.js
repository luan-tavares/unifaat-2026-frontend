import MessageModel from '../Models/MessageModel.js'

const RECENT_LIMIT = 10

/**
 * As últimas mensagens do chat (tabela messages), da mais nova para a mais antiga.
 * A consulta fica aqui para que Controller, Tool ou Command possam reaproveitá-la.
 */
export default {
    async recent(limit = RECENT_LIMIT) {
        const messages = await MessageModel.findAll({
            order: [['date', 'DESC']],
            limit,
            attributes: ['id', 'name', 'message', 'date']
        })

        return messages.map((message) => message.toJSON())
    }
}
