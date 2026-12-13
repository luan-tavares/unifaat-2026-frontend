import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

/**
 * Busca mensagens do chat por palavra ou trecho, ignorando maiúsculas e minúsculas (ILIKE).
 * O termo vai como parâmetro do Sequelize, nunca concatenado no SQL.
 * Fica no Service para ser reaproveitada por Tool, Controller ou Command.
 */
export default {
    async search(term, limit = 10) {
        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${term}%` } },
            order: [['date', 'DESC']],
            limit,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((row) => ({
            autor: row.name,
            mensagem: row.message,
            horario: row.date
        }))
    }
}
