import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

// % e _ são curingas do LIKE: escapados, são procurados como texto comum
const escapeLike = (term) => term.replace(/[\\%_]/g, '\\$&')

/**
 * Busca no chat da turma por palavra ou trecho, sem diferenciar maiúsculas de minúsculas.
 */
export default {
    async search({ term, limit }) {
        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${escapeLike(term)}%` } },
            order: [['date', 'DESC']],
            limit,
            attributes: ['name', 'message', 'date']
        })

        return messages.map(({ name, message, date }) => ({ autor: name, mensagem: message, horario: date }))
    }
}
