import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

/**
 * Busca de mensagens do chat por palavra ou trecho. Só leitura.
 */
export default {
    async search(term, limit = 10) {
        // %, _ e \ são curingas do LIKE: escapados para serem procurados como texto
        const escapedTerm = term.replace(/[\\%_]/g, '\\$&')

        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${escapedTerm}%` } },
            order: [['date', 'DESC']],
            limit,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((message) => ({
            autor: message.name,
            mensagem: message.message,
            horario: message.date
        }))
    }
}
