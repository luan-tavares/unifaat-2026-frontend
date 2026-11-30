import MessageModel from '../Models/MessageModel.js'

export default {
    async list() {
        return MessageModel.findAll({
            attributes: ['id', 'name', 'message', 'date'],
            order: [['date', 'DESC'], ['id', 'DESC']],
            limit: 10,
            raw: true
        })
    }
}
