import MessageModel from '../Models/MessageModel.js'

const RECENT_LIMIT = 10

/**
 * As mensagens mais recentes do chat (tabela messages), da mais nova para a mais antiga.
 * É a consulta que o cache de GET /api/mensagens/recentes evita repetir.
 */
export default {
    async recent() {
        return MessageModel.findAll({
            attributes: ['id', 'name', 'message', 'date'],
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit: RECENT_LIMIT,
            raw: true
        })
    }
}
