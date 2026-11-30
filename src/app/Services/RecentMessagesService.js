import MessageModel from '../Models/MessageModel.js'

const MESSAGES_LIMIT = 10

/**
 * As últimas mensagens do chat, da mais nova para a mais antiga.
 * O id desempata mensagens gravadas com a mesma data. O ip não sai na resposta: a rota é pública.
 */
export default {
    async recent() {
        return MessageModel.findAll({
            attributes: ['id', 'name', 'message', 'date'],
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit: MESSAGES_LIMIT
        })
    }
}
