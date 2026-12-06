import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

/**
 * Busca no chat por palavra ou trecho, sem diferenciar maiúsculas de minúsculas (ILIKE do Postgres).
 * O termo vai como parâmetro do Sequelize, nunca concatenado no SQL.
 * Mora no Service (e não na Tool) para que qualquer porta de entrada reaproveite: Tool MCP, Controller HTTP, Command.
 */
export default {
    async buscar(termo, limite) {
        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${termo}%` } },
            order: [['date', 'DESC']],
            limit: limite,
            attributes: ['name', 'message', 'date'],
            raw: true
        })

        return messages.map(({ name, message, date }) => ({ autor: name, mensagem: message, horario: date }))
    }
}
