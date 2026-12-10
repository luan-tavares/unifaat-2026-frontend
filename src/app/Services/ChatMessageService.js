import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

/**
 * Consultas de leitura sobre as mensagens gravadas no chat da turma.
 * Fica no Service para ser reaproveitado por qualquer porta de entrada
 * (Tool MCP, Controller HTTP, Command, etc.) sem duplicar consulta.
 */
export default {
    async buscarPorTermo(termo, limite = 10) {
        const messages = await MessageModel.findAll({
            where: {
                message: {
                    [Op.iLike]: `%${termo}%`
                }
            },
            order: [['date', 'DESC']],
            limit: limite,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((item) => ({
            autor: item.name,
            mensagem: item.message,
            horario: item.date
        }))
    }
}
