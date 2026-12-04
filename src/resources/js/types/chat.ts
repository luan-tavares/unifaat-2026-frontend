// As salas do chat: todo evento de chat leva a sala no payload (room)
export const CHAT_ROOMS = ["geral", "dev"] as const
export type ChatRoom = typeof CHAT_ROOMS[number]

export type ChatMessage = {
    name: string
    room: ChatRoom
    text: string
    sentAt: number
}

export type OnlineUser = {
    id: string
    name: string
    ip: string
}

export type ChatJoin = {
    name: string
    room: ChatRoom
    sentAt: number
}

export type ChatLeave = {
    name: string
    room: ChatRoom
    sentAt: number
}

export type ChatTyping = {
    name: string
    room: ChatRoom
}

// O que o client manda em chat:image (data = dataURL base64 do arquivo original)
export type ChatImageUpload = {
    name: string
    room: ChatRoom
    filename: string
    data: string
}

// O que volta do worker (pelo exchange results): a miniatura já processada
export type ChatImage = {
    name: string
    room: ChatRoom
    filename: string
    thumb: string
    sentAt: number
}

export type ChatImageError = {
    filename: string
    reason: string
}

export type ChatFeedItem =
    | { kind: "message"; room: ChatRoom; message: ChatMessage }
    | { kind: "join"; room: ChatRoom; join: ChatJoin }
    | { kind: "leave"; room: ChatRoom; leave: ChatLeave }
    | { kind: "image"; room: ChatRoom; image: ChatImage }