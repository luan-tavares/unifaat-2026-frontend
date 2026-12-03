import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

// % e _ são curingas do LIKE: escapados, o termo é procurado ao pé da letra
const escapeLike = (termo) => termo.replace(/[\\%_]/g, (caractere) => `\\${caractere}`)

/**
 * Busca de mensagens do chat por palavra ou trecho, sem diferenciar maiúsculas de minúsculas.
 * Fica no Service para servir a qualquer porta de entrada (Tool MCP, Controller HTTP, Command).
 * O termo vai como parâmetro do Sequelize, nunca concatenado no SQL.
 */
export default {
    async search(termo, limite = 10) {
        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${escapeLike(termo)}%` } },
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit: limite,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((message) => ({
            autor: message.name,
            mensagem: message.message,
            horario: message.date
        }))
    }
}
