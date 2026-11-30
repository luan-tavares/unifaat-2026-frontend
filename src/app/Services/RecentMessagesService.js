import MessageModel from '../Models/MessageModel.js'

const RECENT_LIMIT = 10

/**
 * As últimas mensagens do chat (tabela messages), da mais nova para a mais antiga.
 * Só a consulta: quem decide se vem do cache é o RecentMessagesController.
 */
export default {
    async recentes() {
        return MessageModel.findAll({
            order: [['date', 'DESC']],
            limit: RECENT_LIMIT,
            attributes: ['name', 'message', 'date'],
            raw: true
        })
    }
}
