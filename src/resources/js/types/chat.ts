// As salas do chat (TF10): cada evento de chat viaja com a sala no payload
export type ChatRoom = "geral" | "dev"

// A mensagem que viaja pelo túnel: o servidor websocket carimba a hora (sentAt)
export type ChatMessage = {
    name: string
    room: ChatRoom
    text: string
    sentAt: number
}

// Quem está online: o servidor websocket junta a lista de todas as réplicas e manda em presence:list
export type OnlineUser = {
    id: string
    name: string
    ip: string
}

// "fulano entrou na sala": o aviso de quem acabou de dar chat:join
export type ChatJoin = {
    name: string
    room: ChatRoom
    sentAt: number
}

// "fulano saiu da sala" (TF10): o aviso de quem deu chat:leave
export type ChatLeave = {
    name: string
    room: ChatRoom
    sentAt: number
}

// "fulano está digitando…" (TF10): só o nome e a sala, sem hora
export type ChatTyping = {
    name: string
    room: ChatRoom
}

// Imagem já processada pelo worker (TF10): volta pelo exchange results com a miniatura (dataURL)
export type ChatImage = {
    name: string
    room: ChatRoom
    filename: string
    thumb: string
    sentAt: number
}

// O que o client emite em chat:image: o arquivo lido pelo FileReader (dataURL em base64)
export type ChatImageUpload = {
    name: string
    room: ChatRoom
    filename: string
    data: string
}

// A lista da sala mistura mensagens, avisos e imagens
export type ChatFeedItem =
    | { kind: "message"; message: ChatMessage }
    | { kind: "join"; join: ChatJoin }
    | { kind: "leave"; leave: ChatLeave }
    | { kind: "image"; image: ChatImage }
