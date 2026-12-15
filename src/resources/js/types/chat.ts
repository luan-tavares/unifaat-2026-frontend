export type ChatRoom = "geral" | "dev"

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

export type ChatImage = {
    name: string
    room: ChatRoom
    filename: string
    thumb: string
    sentAt: number
}

export type ChatFeedItem =
    | { id: string; kind: "message"; message: ChatMessage }
    | { id: string; kind: "join"; join: ChatJoin }
    | { id: string; kind: "leave"; leave: ChatLeave }
    | { id: string; kind: "image"; image: ChatImage }
