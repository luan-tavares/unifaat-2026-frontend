import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

/**
 * TF12: busca de mensagens do chat por palavra. Fica no Service (e não na Tool) para que qualquer
 * porta de entrada reaproveite a mesma consulta: a Tool MCP hoje, um Controller HTTP amanhã.
 */

// % e _ são curingas do LIKE: escapados, o termo é procurado como texto literal ("50%" não vira "qualquer coisa")
function escapeLike(term) {
    return term.replace(/[\\%_]/g, (character) => `\\${character}`)
}

export default {
    /**
     * Mensagens cujo texto contém o termo, ignorando maiúsculas e minúsculas (iLike do Postgres),
     * da mais nova para a mais antiga. Sem resultado = lista vazia.
     * O termo vai como parâmetro pelo Sequelize: nada de SQL montado concatenando texto.
     */
    async search(term, limit) {
        const messages = await MessageModel.findAll({
            where: {
                message: { [Op.iLike]: `%${escapeLike(term)}%` }
            },
            order: [['date', 'DESC']],
            limit,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((message) => ({
            autor: message.name,
            mensagem: message.message,
            horário: message.date
        }))
    }
}
