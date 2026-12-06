import MessageModel from '../Models/MessageModel.js'

const DEFAULT_LIMIT = 10

export default {
    async recent(limit = DEFAULT_LIMIT) {
        return MessageModel.findAll({
            attributes: ['id', 'name', 'message', 'date'],
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit,
            raw: true
        })
    }
}
