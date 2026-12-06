import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

const DEFAULT_LIMIT = 10

function escapeLike(term) {
    return term.replace(/[\\%_]/g, (char) => `\\${char}`)
}

export default {
    async search(term, limit = DEFAULT_LIMIT) {
        const messages = await MessageModel.findAll({
            where: {
                message: { [Op.iLike]: `%${escapeLike(term)}%` }
            },
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit,
            attributes: ['name', 'message', 'date'],
            raw: true
        })

        return messages.map((row) => ({
            autor: row.name,
            mensagem: row.message,
            horário: row.date
        }))
    }
}
