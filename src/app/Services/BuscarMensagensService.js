import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

export default async function buscarMensagens({ termo, limite }) {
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

    return messages.map((message) => message.toJSON())
}