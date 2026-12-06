import { Op } from 'sequelize'
import MessageModel from '../Models/MessageModel.js'

// % e _ são curingas do LIKE: o termo digitado vale como texto literal, então eles (e a barra) são escapados
const escapeLike = (term) => term.replace(/[\\%_]/g, '\\$&')

/**
 * Busca no histórico do chat (tabela messages) as mensagens que contêm um termo, sem diferenciar maiúsculas
 * de minúsculas (Op.iLike), da mais nova para a mais antiga. Só leitura.
 * Fica no Service porque outras portas de entrada (um Controller HTTP, por exemplo) podem precisar da mesma busca.
 */
export default {
    async search(term, limit = 10) {
        const messages = await MessageModel.findAll({
            where: { message: { [Op.iLike]: `%${escapeLike(term)}%` } },
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((message) => ({
            autor: message.name,
            mensagem: message.message,
            horario: message.date.toISOString()
        }))
    }
}
