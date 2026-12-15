import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent, MouseEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import { ChatFeedRow } from "./ChatFeedRow"
import type {
    ChatFeedItem,
    ChatImage,
    ChatJoin,
    ChatLeave,
    ChatMessage,
    ChatRoom,
    ChatTyping,
    OnlineUser,
} from "../types/chat"

const ROOMS: readonly ChatRoom[] = ["geral", "dev"]
const DEFAULT_ROOM: ChatRoom = "geral"
const TYPING_THROTTLE_MS = 1500
const TYPING_TIMEOUT_MS = 3000
const MAX_IMAGE_BYTES = 500 * 1024

const EMOJIS = [
    { emoji: "🔥", label: "fogo" },
    { emoji: "💣", label: "bomba" },
    { emoji: "😉", label: "piscar" },
    { emoji: "💧", label: "água" },
    { emoji: "🎉", label: "festa" },
] as const

type FeedsByRoom = Record<ChatRoom, ChatFeedItem[]>

function createEmptyFeeds(): FeedsByRoom {
    return { geral: [], dev: [] }
}

function formatTypingLabel(names: readonly string[]): string {
    if (names.length === 0) {
        return ""
    }
    if (names.length === 1) {
        return `${names[0]} está digitando…`
    }
    const last = names[names.length - 1]
    const head = names.slice(0, -1).join(", ")
    return `${head} e ${last} estão digitando…`
}

export function ChatApp() {
    const [nameDraft, setNameDraft] = useState("")
    const [name, setName] = useState("")
    const [isJoined, setIsJoined] = useState(false)
    const [room, setRoom] = useState<ChatRoom>(DEFAULT_ROOM)
    const [feedsByRoom, setFeedsByRoom] = useState<FeedsByRoom>(createEmptyFeeds)
    const [text, setText] = useState("")
    const [isConnected, setIsConnected] = useState(false)
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [typingUsers, setTypingUsers] = useState<string[]>([])
    const [imageError, setImageError] = useState("")
    const [isSendingImage, setIsSendingImage] = useState(false)

    const socketRef = useRef<Socket | null>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const roomRef = useRef<ChatRoom>(DEFAULT_ROOM)
    const lastTypingSentRef = useRef<number>(0)
    const typingTimersRef = useRef(new Map<string, number>())
    const feedSeqRef = useRef<number>(0)

    const currentFeed = feedsByRoom[room]

    function nextItemId(prefix: string): string {
        feedSeqRef.current += 1
        return `${prefix}-${feedSeqRef.current}`
    }

    function clearAllTypingTimers(): void {
        for (const timer of typingTimersRef.current.values()) {
            clearTimeout(timer)
        }
        typingTimersRef.current.clear()
        setTypingUsers([])
    }

    function removeTypingUser(userName: string): void {
        const existingTimer = typingTimersRef.current.get(userName)
        if (existingTimer) {
            clearTimeout(existingTimer)
            typingTimersRef.current.delete(userName)
        }
        setTypingUsers(current => current.filter(item => item !== userName))
    }

    function appendToRoom(targetRoom: ChatRoom, item: ChatFeedItem): void {
        setFeedsByRoom(current => ({
            ...current,
            [targetRoom]: [...current[targetRoom], item],
        }))
    }

    useEffect(() => {
        if (!isJoined) {
            return
        }

        const socket = io({ transports: ["websocket"] })

        const handleConnect = () => {
            setIsConnected(true)
            socket.emit("chat:join", { name, room: roomRef.current })
        }
        const handleDisconnect = () => setIsConnected(false)
        const handleOnline = (users: OnlineUser[]) => setOnline(users)

        const handleMessage = (message: ChatMessage) => {
            removeTypingUser(message.name)
            appendToRoom(message.room, { id: nextItemId("msg"), kind: "message", message })
        }
        const handleJoined = (join: ChatJoin) => {
            appendToRoom(join.room, { id: nextItemId("join"), kind: "join", join })
        }
        const handleLeft = (leave: ChatLeave) => {
            removeTypingUser(leave.name)
            appendToRoom(leave.room, { id: nextItemId("leave"), kind: "leave", leave })
        }
        const handleImage = (image: ChatImage) => {
            removeTypingUser(image.name)
            appendToRoom(image.room, { id: nextItemId("img"), kind: "image", image })
            if (image.name === name) {
                setIsSendingImage(false)
            }
        }

        const handleTyping = (typing: ChatTyping) => {
            if (typing.name === name || typing.room !== roomRef.current) {
                return
            }
            const existingTimer = typingTimersRef.current.get(typing.name)
            if (existingTimer) {
                clearTimeout(existingTimer)
            }
            setTypingUsers(current =>
                current.includes(typing.name) ? current : [...current, typing.name],
            )
            const timer = window.setTimeout(() => {
                typingTimersRef.current.delete(typing.name)
                setTypingUsers(current => current.filter(item => item !== typing.name))
            }, TYPING_TIMEOUT_MS)
            typingTimersRef.current.set(typing.name, timer)
        }

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("chat:message", handleMessage)
        socket.on("chat:joined", handleJoined)
        socket.on("chat:left", handleLeft)
        socket.on("chat:typing", handleTyping)
        socket.on("chat:image", handleImage)
        socket.on("presence:list", handleOnline)
        socketRef.current = socket

        return () => {
            clearAllTypingTimers()
            socket.off("connect", handleConnect)
            socket.off("disconnect", handleDisconnect)
            socket.off("chat:message", handleMessage)
            socket.off("chat:joined", handleJoined)
            socket.off("chat:left", handleLeft)
            socket.off("chat:typing", handleTyping)
            socket.off("chat:image", handleImage)
            socket.off("presence:list", handleOnline)
            socket.disconnect()
            socketRef.current = null
        }
    }, [isJoined, name])

    useEffect(() => {
        const list = listRef.current
        if (!list) {
            return
        }
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
    }, [currentFeed, room])

    function handleNameChange(event: ChangeEvent<HTMLInputElement>): void {
        setNameDraft(event.target.value)
    }

    function handleEnterChat(event: FormEvent<HTMLFormElement>): void {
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

    function handleTextChange(event: ChangeEvent<HTMLInputElement>): void {
        const nextValue = event.target.value
        setText(nextValue)
        if (!isConnected || !nextValue.trim()) {
            return
        }
        const now = Date.now()
        if (now - lastTypingSentRef.current < TYPING_THROTTLE_MS) {
            return
        }
        lastTypingSentRef.current = now
        socketRef.current?.emit("chat:typing", { name, room: roomRef.current })
    }

    function handleSendMessage(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault()
        const trimmed = text.trim()
        if (!trimmed || !isConnected) {
            return
        }
        socketRef.current?.emit("chat:message", { name, room: roomRef.current, text: trimmed })
        setText("")
    }

    function handleClickEmoji(event: MouseEvent<HTMLButtonElement>): void {
        const emoji = event.currentTarget.dataset.emoji
        if (!emoji || !isConnected) {
            return
        }
        socketRef.current?.emit("chat:message", { name, room: roomRef.current, text: emoji })
    }

    function handleSelectRoom(event: MouseEvent<HTMLButtonElement>): void {
        const targetRoom = event.currentTarget.dataset.room as ChatRoom | undefined
        if (!targetRoom || targetRoom === roomRef.current || !isConnected) {
            return
        }
        const previousRoom = roomRef.current
        socketRef.current?.emit("chat:leave", { name, room: previousRoom })
        clearAllTypingTimers()
        roomRef.current = targetRoom
        setRoom(targetRoom)
        setImageError("")
        socketRef.current?.emit("chat:join", { name, room: targetRoom })
    }

    function handleLeaveRoom(): void {
        socketRef.current?.emit("chat:leave", { name, room: roomRef.current })
        clearAllTypingTimers()
        roomRef.current = DEFAULT_ROOM
        setRoom(DEFAULT_ROOM)
        setFeedsByRoom(createEmptyFeeds())
        setOnline([])
        setText("")
        setImageError("")
        setIsSendingImage(false)
        setIsConnected(false)
        setIsJoined(false)
    }

    function handleOpenImagePicker(): void {
        setImageError("")
        fileInputRef.current?.click()
    }

    function handleImageSelect(event: ChangeEvent<HTMLInputElement>): void {
        const file = event.target.files?.[0]
        event.target.value = ""
        if (!file || !isConnected) {
            return
        }
        if (!file.type.startsWith("image/")) {
            setImageError("Selecione um arquivo de imagem válido.")
            return
        }
        if (file.size > MAX_IMAGE_BYTES) {
            setImageError("A imagem excede o limite máximo de 500 KB.")
            return
        }
        setImageError("")
        setIsSendingImage(true)
        const reader = new FileReader()
        reader.onload = () => {
            if (typeof reader.result !== "string") {
                setIsSendingImage(false)
                setImageError("Não foi possível ler a imagem selecionada.")
                return
            }
            socketRef.current?.emit("chat:image", {
                name,
                room: roomRef.current,
                filename: file.name,
                data: reader.result,
            })
        }
        reader.onerror = () => {
            setIsSendingImage(false)
            setImageError("Erro ao ler o arquivo de imagem.")
        }
        reader.readAsDataURL(file)
    }

    if (!isJoined) {
        return (
            <form className="card" onSubmit={handleEnterChat}>
                <div className="card-body d-flex flex-column gap-3">
                    <label className="form-label mb-0" htmlFor="chat-name">Seu nome</label>
                    <input
                        id="chat-name"
                        className="form-control"
                        value={nameDraft}
                        onChange={handleNameChange}
                        placeholder="Como você quer aparecer?"
                        maxLength={30}
                        autoFocus
                    />
                    <button className="btn btn-primary" type="submit">Entrar na sala</button>
                </div>
            </form>
        )
    }

    const statusClass = isConnected ? "text-bg-success" : "text-bg-secondary"
    const statusLabel = isConnected ? "conectado" : "conectando..."
    const typingLabel = formatTypingLabel(typingUsers)
    const isTypingVisible = typingLabel.length > 0

    return (
        <>
        <div className="card">
            <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="d-flex align-items-center gap-2">
                    <div className="btn-group btn-group-sm" role="group" aria-label="Salas">
                        {ROOMS.map(roomItem => {
                            const isActive = roomItem === room
                            const btnClass = isActive ? "btn-primary" : "btn-outline-primary"
                            return (
                                <button
                                    key={roomItem}
                                    type="button"
                                    className={`btn ${btnClass}`}
                                    data-room={roomItem}
                                    disabled={!isConnected}
                                    onClick={handleSelectRoom}
                                >
                                    # {roomItem}
                                </button>
                            )
                        })}
                    </div>
                    <strong>{name}</strong>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <span className={`badge ${statusClass}`}>{statusLabel}</span>
                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={handleLeaveRoom}
                    >
                        Sair da sala
                    </button>
                </div>
            </div>

            <div ref={listRef} className="card-body" style={{ height: "55vh", overflowY: "auto" }}>
                {currentFeed.length === 0 && (
                    <p className="text-muted">
                        Nenhuma mensagem em #{room} ainda. Escreva a primeira.
                    </p>
                )}
                {currentFeed.map(item => (
                    <ChatFeedRow key={item.id} item={item} currentName={name} />
                ))}
            </div>

            {isTypingVisible && (
                <div className="px-3 py-1 border-top bg-body-tertiary text-muted small fst-italic">
                    {typingLabel}
                </div>
            )}
            {imageError && (
                <div className="px-3 py-1 border-top bg-danger-subtle text-danger-emphasis small">
                    {imageError}
                </div>
            )}

            <div className="card-footer d-flex flex-wrap align-items-center gap-2 pb-0 border-top-0">
                {EMOJIS.map(item => (
                    <button
                        key={item.emoji}
                        type="button"
                        className="btn btn-outline-secondary fs-4 py-0"
                        data-emoji={item.emoji}
                        title={item.label}
                        aria-label={item.label}
                        disabled={!isConnected}
                        onClick={handleClickEmoji}
                    >
                        {item.emoji}
                    </button>
                ))}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="d-none"
                    onChange={handleImageSelect}
                />
                <button
                    type="button"
                    className="btn btn-outline-secondary ms-auto"
                    disabled={!isConnected}
                    onClick={handleOpenImagePicker}
                >
                    {isSendingImage ? "📎 enviando..." : "📎 imagem"}
                </button>
            </div>

            <form className="card-footer d-flex gap-2" onSubmit={handleSendMessage}>
                <input
                    className="form-control"
                    value={text}
                    onChange={handleTextChange}
                    placeholder={`Mensagem em #${room}...`}
                    maxLength={500}
                    autoFocus
                />
                <button className="btn btn-primary" type="submit" disabled={!isConnected}>
                    Enviar
                </button>
            </form>
        </div>

        <div className="card mt-3">
            <div className="card-header"><strong>Online agora ({online.length})</strong></div>
            <ul className="list-group list-group-flush">
                {online.length === 0 && (
                    <li className="list-group-item text-muted">Ninguém por aqui ainda.</li>
                )}
                {online.map(user => {
                    const isMe = user.name === name
                    return (
                        <li
                            key={user.id}
                            className="list-group-item d-flex justify-content-between align-items-center"
                        >
                            <span>🟢 {user.name}{isMe ? " (você)" : ""}</span>
                            <code>{user.ip}</code>
                        </li>
                    )
                })}
            </ul>
        </div>
        </>
    )
}
