export function isChatRoom(room) {
    return room === 'geral' || room === 'dev'
}

export function chatMember(socket, room) {
    const { name, room: currentRoom } = socket.data
    if (!name || !isChatRoom(room) || room !== currentRoom) return null

    return { userId: socket.id, name, room }
}
