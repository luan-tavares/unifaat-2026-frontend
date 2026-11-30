export type Room = 'geral' | 'dev'

export type ChatMember = {
    userId: string
    name: string
    room: Room
}

export type ChatNotice = ChatMember & { id: string; sentAt: number }
export type ChatMessage = ChatNotice & { text: string }
export type ChatImage = ChatNotice & { filename: string; thumb: string }
export type OnlineUser = { id: string; name: string; ip: string }

export type ChatFeedItem =
    | { kind: 'message'; entry: ChatMessage }
    | { kind: 'join'; entry: ChatNotice }
    | { kind: 'leave'; entry: ChatNotice }
    | { kind: 'image'; entry: ChatImage }
