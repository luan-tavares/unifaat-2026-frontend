import type { ChatFeedItem } from "../types/chat"

const EMOJI_SET = new Set(["🔥", "💣", "😉", "💧", "🎉"])

type ChatFeedRowProps = {
    item: ChatFeedItem
    currentName: string
}

function formatTime(sentAt: number): string {
    return new Date(sentAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    })
}

export function ChatFeedRow({ item, currentName }: ChatFeedRowProps) {
    if (item.kind === "join") {
        const who = item.join.name === currentName ? "Você" : item.join.name
        return (
            <p className="text-center my-2">
                <span className="badge rounded-pill bg-success-subtle text-success-emphasis fw-normal px-3 py-2">
                    ➜ {who} entrou na sala · {formatTime(item.join.sentAt)}
                </span>
            </p>
        )
    }

    if (item.kind === "leave") {
        const who = item.leave.name === currentName ? "Você" : item.leave.name
        return (
            <p className="text-center my-2">
                <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis fw-normal px-3 py-2">
                    ← {who} saiu da sala · {formatTime(item.leave.sentAt)}
                </span>
            </p>
        )
    }

    if (item.kind === "image") {
        const { image } = item
        const isMine = image.name === currentName
        const align = isMine ? "align-items-end" : "align-items-start"
        const author = isMine ? "Você" : image.name
        return (
            <div className={`d-flex flex-column ${align} mb-2`}>
                <small className="text-muted">
                    {author} enviou uma imagem · {formatTime(image.sentAt)}
                </small>
                <div className="border rounded-3 p-2 bg-light" style={{ maxWidth: "75%" }}>
                    <img
                        src={image.thumb}
                        alt={image.filename}
                        className="img-fluid rounded-2 d-block"
                        style={{ maxHeight: "240px" }}
                    />
                    <small className="text-muted d-block mt-1">{image.filename}</small>
                </div>
            </div>
        )
    }

    const { message } = item
    const isMine = message.name === currentName
    const align = isMine ? "align-items-end" : "align-items-start"
    const bubble = isMine ? "bg-primary text-white" : "bg-light"
    const isEmoji = EMOJI_SET.has(message.text)
    const size = isEmoji ? "fs-1" : ""

    return (
        <div className={`d-flex flex-column ${align} mb-2`}>
            <small className="text-muted">
                {isMine ? "você" : message.name} · {formatTime(message.sentAt)}
            </small>
            <span className={`rounded-3 px-3 py-2 ${bubble} ${size}`} style={{ maxWidth: "75%" }}>
                {message.text}
            </span>
        </div>
    )
}
