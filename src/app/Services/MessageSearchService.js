import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

const DEFAULT_LIMIT = 10

// O termo vai dentro de um padrão LIKE: % e _ digitados pelo usuário são texto, não curinga
function escapeLike(term) {
    return term.replace(/[\\%_]/g, (char) => `\\${char}`)
}

/**
 * Busca de mensagens do chat por palavra (tabela messages, gravada pelo worker da fila save-message).
 * Fica no Service para servir a quem precisar: hoje a Tool MCP buscar_mensagens, amanhã um Controller HTTP.
 */
export default {
    // Mensagens que contêm o termo, sem diferenciar maiúsculas de minúsculas, da mais nova para a mais antiga
    async search(term, limit = DEFAULT_LIMIT) {
        return MessageModel.findAll({
            attributes: [
                ['name', 'autor'],
                ['message', 'mensagem'],
                ['date', 'horario']
            ],
            where: {
                message: { [Op.iLike]: `%${escapeLike(term)}%` }
            },
            order: [['date', 'DESC']],
            limit,
            raw: true
        })
    }
}
