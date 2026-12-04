import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent, KeyboardEvent, MouseEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import { CHAT_ROOMS } from "../types/chat"
import type { ChatFeedItem, ChatImage, ChatImageError, ChatImageUpload, ChatJoin, ChatLeave, ChatMessage, ChatRoom, ChatTyping, OnlineUser } from "../types/chat"
import { LoadButton } from "./LoadButton"

const EMOJIS = [
    { emoji: "🔥", label: "fogo" },
    { emoji: "💣", label: "bomba" },
    { emoji: "😉", label: "piscar" },
    { emoji: "💧", label: "água" },
    { emoji: "🎉", label: "festa" },
]

const BOT_NAME = "🤖 ia"
const ASSISTANT_MENTION = "@ia "
const BOT_TIMEOUT_MS = 40000

const TYPING_THROTTLE_MS = 1500
const TYPING_HIDE_MS = 3000

const MAX_IMAGE_BYTES = 500 * 1024

const DEFAULT_ROOM: ChatRoom = "geral"

function formatTime(sentAt: number): string {
    return new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

function isChatRoom(value: string | undefined): value is ChatRoom {
    return CHAT_ROOMS.some(room => room === value)
}

function typingLabel(names: string[]): string {
    if (names.length === 1) {
        return `${names[0]} está digitando…`
    }

    const head = names.slice(0, -1).join(", ")
    const last = names[names.length - 1]

    return `${head} e ${last} estão digitando…`
}

export function ChatApp() {
    const [nameDraft, setNameDraft] = useState("")
    const [name, setName] = useState("")
    const [isJoined, setIsJoined] = useState(false)
    const [room, setRoom] = useState<ChatRoom>(DEFAULT_ROOM)
    const [feed, setFeed] = useState<ChatFeedItem[]>([])
    const [text, setText] = useState("")
    const [isConnected, setIsConnected] = useState(false)
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [isBotThinking, setIsBotThinking] = useState(false)
    const [isMentionDismissed, setIsMentionDismissed] = useState(false)
    const [typingNames, setTypingNames] = useState<string[]>([])
    const [isSendingImage, setIsSendingImage] = useState(false)
    const [imageError, setImageError] = useState("")

    const socketRef = useRef<Socket | null>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const imageInputRef = useRef<HTMLInputElement>(null)
    const roomRef = useRef<ChatRoom>(DEFAULT_ROOM)
    const lastTypingSentRef = useRef(0)
    const typingTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())

    function clearAllTyping() {
        typingTimersRef.current.forEach(timer => clearTimeout(timer))
        typingTimersRef.current.clear()
        setTypingNames([])
    }

    useEffect(() => {
        if (!isJoined) {
            return
        }

        const socket = io({ transports: ["websocket"] })
        const timers = typingTimersRef.current

        const stopTyping = (who: string) => {
            const timer = timers.get(who)

            if (timer) {
                clearTimeout(timer)
                timers.delete(who)
            }

            setTypingNames(current => current.filter(item => item !== who))
        }

        const aoConectar = () => {
            setIsConnected(true)
            socket.emit("chat:join", { name, room: roomRef.current })
        }
        const aoDesconectar = () => setIsConnected(false)
        const aoReceber = (message: ChatMessage) => {
            setFeed(current => [...current, { kind: "message", room: message.room, message }])
            stopTyping(message.name)

            if (message.name === BOT_NAME) {
                setIsBotThinking(false)
            }
        }
        const aoEntrarAlguem = (join: ChatJoin) => setFeed(current => [...current, { kind: "join", room: join.room, join }])
        const aoSairAlguem = (leave: ChatLeave) => {
            setFeed(current => [...current, { kind: "leave", room: leave.room, leave }])
            stopTyping(leave.name)
        }
        const aoReceberOnline = (users: OnlineUser[]) => setOnline(users)

        const aoDigitarAlguem = (typing: ChatTyping) => {
            if (typing.name === name || typing.room !== roomRef.current) {
                return
            }

            const previous = timers.get(typing.name)

            if (previous) {
                clearTimeout(previous)
            }

            timers.set(typing.name, setTimeout(() => stopTyping(typing.name), TYPING_HIDE_MS))
            setTypingNames(current => current.includes(typing.name) ? current : [...current, typing.name])
        }

        const aoReceberImagem = (image: ChatImage) => {
            setFeed(current => [...current, { kind: "image", room: image.room, image }])

            if (image.name === name) {
                setIsSendingImage(false)
            }
        }
        const aoRecusarImagem = (error: ChatImageError) => {
            setIsSendingImage(false)
            setImageError(`${error.filename}: ${error.reason}`)
        }

        socket.on("connect", aoConectar)
        socket.on("disconnect", aoDesconectar)
        socket.on("chat:message", aoReceber)
        socket.on("chat:joined", aoEntrarAlguem)
        socket.on("chat:left", aoSairAlguem)
        socket.on("chat:typing", aoDigitarAlguem)
        socket.on("chat:image", aoReceberImagem)
        socket.on("chat:image-error", aoRecusarImagem)
        socket.on("presence:list", aoReceberOnline)

        socketRef.current = socket

        return () => {
            socket.off("connect", aoConectar)
            socket.off("disconnect", aoDesconectar)
            socket.off("chat:message", aoReceber)
            socket.off("chat:joined", aoEntrarAlguem)
            socket.off("chat:left", aoSairAlguem)
            socket.off("chat:typing", aoDigitarAlguem)
            socket.off("chat:image", aoReceberImagem)
            socket.off("chat:image-error", aoRecusarImagem)
            socket.off("presence:list", aoReceberOnline)
            socket.disconnect()
            socketRef.current = null

            timers.forEach(timer => clearTimeout(timer))
            timers.clear()
        }
    }, [isJoined, name])

    useEffect(() => {
        const list = listRef.current
        if (!list) return
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
    }, [feed, isBotThinking, typingNames, room])

    useEffect(() => {
        if (!isBotThinking) {
            return
        }

        const timer = setTimeout(() => setIsBotThinking(false), BOT_TIMEOUT_MS)

        return () => clearTimeout(timer)
    }, [isBotThinking])

    function aoEntrar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const trimmed = nameDraft.trim()

        if (!trimmed) {
            return
        }

        roomRef.current = DEFAULT_ROOM
        setRoom(DEFAULT_ROOM)
        setName(trimmed)
        setIsJoined(true)
    }

    function aoTrocarSala(event: MouseEvent<HTMLButtonElement>) {
        const nextRoom = event.currentTarget.dataset.room

        if (!isChatRoom(nextRoom) || nextRoom === room) {
            return
        }

        socketRef.current?.emit("chat:leave", { name, room })
        socketRef.current?.emit("chat:join", { name, room: nextRoom })

        roomRef.current = nextRoom
        setRoom(nextRoom)
        clearAllTyping()
        setIsBotThinking(false)
    }

    function aoSairDaSala() {
        socketRef.current?.emit("chat:leave", { name, room })

        clearAllTyping()
        setIsBotThinking(false)
        setIsSendingImage(false)
        setImageError("")
        setOnline([])
        setIsConnected(false)
        setIsJoined(false)
    }

    function aoEnviar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const trimmed = text.trim()

        if (!trimmed || !isConnected) {
            return
        }

        if (trimmed.toLowerCase().startsWith(ASSISTANT_MENTION)) {
            setIsBotThinking(true)
        }

        socketRef.current?.emit("chat:message", { name, room, text: trimmed })
        setText("")
    }

    function aoDigitar(event: ChangeEvent<HTMLInputElement>) {
        setText(event.target.value)
        setIsMentionDismissed(false)

        const now = Date.now()

        if (!event.target.value.trim() || now - lastTypingSentRef.current < TYPING_THROTTLE_MS) {
            return
        }

        lastTypingSentRef.current = now
        socketRef.current?.emit("chat:typing", { name, room })
    }

    function aoEscolherMencao() {
        setText(current => current.replace(/@\w*$/, ASSISTANT_MENTION))
    }

    function aoTeclar(event: KeyboardEvent<HTMLInputElement>) {
        if (!isMentionOpen) {
            return
        }

        if (event.key === "Enter" || event.key === "Tab") {
            event.preventDefault()
            aoEscolherMencao()
            return
        }

        if (event.key === "Escape") {
            setIsMentionDismissed(true)
        }
    }

    function aoClicarMencao(event: MouseEvent<HTMLButtonElement>) {
        event.preventDefault()
        aoEscolherMencao()
    }

    function aoClicarEmoji(event: MouseEvent<HTMLButtonElement>) {
        const emoji = event.currentTarget.dataset.emoji

        if (!emoji || !isConnected) {
            return
        }

        socketRef.current?.emit("chat:message", { name, room, text: emoji })
    }

    function aoClicarImagem() {
        setImageError("")
        imageInputRef.current?.click()
    }

    function aoEscolherImagem(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget
        const file = input.files?.[0]

        input.value = ""

        if (!file) {
            return
        }

        if (!file.type.startsWith("image/")) {
            setImageError(`${file.name}: o arquivo não é uma imagem`)
            return
        }

        if (file.size > MAX_IMAGE_BYTES) {
            setImageError(`${file.name}: imagem maior que 500 KB (${Math.ceil(file.size / 1024)} KB)`)
            return
        }

        const reader = new FileReader()
        const roomOfUpload = room

        reader.onload = () => {
            if (typeof reader.result !== "string") {
                setImageError(`${file.name}: não foi possível ler o arquivo`)
                return
            }

            const upload: ChatImageUpload = { name, room: roomOfUpload, filename: file.name, data: reader.result }

            setIsSendingImage(true)
            socketRef.current?.emit("chat:image", upload)
        }
        reader.onerror = () => setImageError(`${file.name}: não foi possível ler o arquivo`)
        reader.readAsDataURL(file)
    }

    if (!isJoined) {
        return (
            <form className="card" onSubmit={aoEntrar}>
                <div className="card-body d-flex flex-column gap-3">
                    <label className="form-label mb-0" htmlFor="chat-name">Seu nome</label>
                    <input
                        id="chat-name"
                        className="form-control"
                        value={nameDraft}
                        onChange={event => setNameDraft(event.target.value)}
                        placeholder="Como você quer aparecer?"
                        maxLength={30}
                        autoFocus
                    />
                    <button className="btn btn-primary" type="submit">Entrar na sala</button>
                </div>
            </form>
        )
    }

    const mentionFragment = text.match(/(?:^|\s)@(\w*)$/)?.[1]
    const isMentionOpen = mentionFragment !== undefined && "ia".startsWith(mentionFragment.toLowerCase()) && !isMentionDismissed

    const statusClass = isConnected ? "text-bg-success" : "text-bg-secondary"
    const statusLabel = isConnected ? "conectado" : "conectando..."

    const roomFeed = feed.filter(item => item.room === room)

    return (
        <>
        <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                    <div className="btn-group btn-group-sm" role="group" aria-label="Salas">
                        {CHAT_ROOMS.map(item => (
                            <button
                                key={item}
                                type="button"
                                className={`btn ${item === room ? "btn-primary" : "btn-outline-primary"}`}
                                data-room={item}
                                disabled={!isConnected}
                                onClick={aoTrocarSala}
                            >
                                # {item}
                            </button>
                        ))}
                    </div>
                    <strong>{name}</strong>
                </div>

                <div className="d-flex align-items-center gap-2">
                    <span className={`badge ${statusClass}`}>{statusLabel}</span>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={aoSairDaSala}>Sair da sala</button>
                </div>
            </div>

            <div ref={listRef} className="card-body" style={{ height: "55vh", overflowY: "auto" }}>
                {roomFeed.length === 0 && <p className="text-muted">Nenhuma mensagem em # {room} ainda. Escreva a primeira.</p>}

                {roomFeed.map(item => {
                    if (item.kind === "join") {
                        const who = item.join.name === name ? "Você" : item.join.name

                        return (
                            <p key={`join-${item.join.sentAt}-${item.join.name}`} className="text-center my-2">
                                <span className="badge rounded-pill bg-success-subtle text-success-emphasis fw-normal px-3 py-2">
                                    ➜ {who} entrou na sala · {formatTime(item.join.sentAt)}
                                </span>
                            </p>
                        )
                    }

                    if (item.kind === "leave") {
                        return (
                            <p key={`leave-${item.leave.sentAt}-${item.leave.name}`} className="text-center my-2">
                                <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis fw-normal px-3 py-2">
                                    ← {item.leave.name} saiu da sala · {formatTime(item.leave.sentAt)}
                                </span>
                            </p>
                        )
                    }

                    if (item.kind === "image") {
                        const image = item.image
                        const isMine = image.name === name
                        const align = isMine ? "align-items-end" : "align-items-start"

                        return (
                            <div key={`image-${image.sentAt}-${image.name}-${image.filename}`} className={`d-flex flex-column ${align} mb-2`}>
                                <small className="text-muted">{isMine ? "você enviou" : `${image.name} enviou`} uma imagem · {formatTime(image.sentAt)}</small>
                                <img src={image.thumb} alt={image.filename} title={image.filename} className="rounded-3 border" style={{ maxWidth: "min(75%, 320px)" }} />
                            </div>
                        )
                    }

                    const message = item.message
                    const isMine = message.name === name
                    const isBot = message.name === BOT_NAME
                    const align = isMine ? "align-items-end" : "align-items-start"
                    const bubble = isMine ? "bg-primary text-white" : isBot ? "bg-success-subtle text-success-emphasis" : "bg-light"
                    const isEmoji = EMOJIS.some(emojiItem => emojiItem.emoji === message.text)
                    const size = isEmoji ? "fs-1" : ""

                    return (
                        <div key={`${message.sentAt}-${message.name}-${message.text}`} className={`d-flex flex-column ${align} mb-2`}>
                            <small className="text-muted">{isMine ? "você" : message.name} · {formatTime(message.sentAt)}</small>
                            <span className={`rounded-3 px-3 py-2 ${bubble} ${size}`} style={{ maxWidth: "75%", whiteSpace: "pre-wrap" }}>{message.text}</span>
                        </div>
                    )
                })}

                {isBotThinking && <p className="text-muted small mb-0">{BOT_NAME} está consultando as Tools do servidor MCP...</p>}
                {isSendingImage && <p className="text-muted small mb-0">📎 imagem na fila: aguardando o worker processar...</p>}
            </div>

            <div className="card-footer d-flex gap-2 pb-0 border-top-0">
                {EMOJIS.map(item => (
                    <button
                        key={item.emoji}
                        type="button"
                        className="btn btn-outline-secondary fs-4 py-0"
                        data-emoji={item.emoji}
                        title={item.label}
                        aria-label={item.label}
                        disabled={!isConnected}
                        onClick={aoClicarEmoji}
                    >
                        {item.emoji}
                    </button>
                ))}

                <button type="button" className="btn btn-outline-secondary ms-auto" disabled={!isConnected} onClick={aoClicarImagem}>
                    📎 imagem
                </button>
                <input ref={imageInputRef} type="file" accept="image/*" className="d-none" onChange={aoEscolherImagem} />
            </div>

            {imageError && <div className="card-footer border-top-0 pb-0"><div className="alert alert-danger py-2 mb-0 small">{imageError}</div></div>}

            <div className="px-3 pt-2 small text-muted fst-italic" style={{ minHeight: "1.75rem" }}>
                {typingNames.length > 0 && typingLabel(typingNames)}
            </div>

            <form className="card-footer d-flex gap-2 position-relative border-top-0 pt-0" onSubmit={aoEnviar}>
                {isMentionOpen && (
                    <div className="list-group position-absolute bottom-100 start-0 ms-3 mb-1 shadow-sm">
                        <button type="button" className="list-group-item list-group-item-action" onMouseDown={aoClicarMencao}>
                            <strong>@ia</strong> <small className="text-muted">pergunte sobre tarefas, usuários e mensagens · Enter</small>
                        </button>
                    </div>
                )}

                <input
                    className="form-control"
                    value={text}
                    onChange={aoDigitar}
                    onKeyDown={aoTeclar}
                    placeholder={`Mensagem em # ${room}... ou @ para chamar a IA`}
                    maxLength={500}
                    autoFocus
                />
                <button className="btn btn-primary" type="submit" disabled={!isConnected}>Enviar</button>
            </form>
        </div>

        <div className="card mt-3">
            <div className="card-header"><strong>Online agora ({online.length})</strong></div>

            <ul className="list-group list-group-flush">
                {online.length === 0 && <li className="list-group-item text-muted">Ninguém por aqui ainda.</li>}

                {online.map(user => {
                    const isMe = user.name === name

                    return (
                        <li key={user.id} className="list-group-item d-flex justify-content-between align-items-center">
                            <span>🟢 {user.name}{isMe ? " (você)" : ""}</span>
                            <code>{user.ip}</code>
                        </li>
                    )
                })}
            </ul>
        </div>

        <LoadButton />
        </>
    )
}