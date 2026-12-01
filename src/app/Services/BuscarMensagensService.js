import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

// A consulta pode ser reutilizada por Controllers, Jobs ou outras Tools.
export default {
    async buscar(termo, limite = 10) {
        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${termo}%` } },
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
