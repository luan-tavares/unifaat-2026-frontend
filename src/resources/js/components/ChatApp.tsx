import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import type { ChatFeedItem, ChatImage, ChatMember, ChatMessage, ChatNotice, OnlineUser, Room } from "../types/chat"
import { LoadButton } from "./LoadButton"

const ROOMS: Room[] = ["geral", "dev"]
const EMOJIS = ["😀", "👍", "❤️", "🎉", "👋"]
const MAX_IMAGE_BYTES = 500 * 1024
const IMAGE_TYPE = /^image\/(?:png|jpe?g|gif|webp|avif)$/
const time = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" })

export function ChatApp() {
    const [nameDraft, setNameDraft] = useState("")
    const [name, setName] = useState("")
    const [room, setRoom] = useState<Room>("geral")
    const [text, setText] = useState("")
    const [isConnected, setIsConnected] = useState(false)
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [feed, setFeed] = useState<ChatFeedItem[]>([])
    const [typing, setTyping] = useState<Record<string, ChatMember>>({})
    const [imageError, setImageError] = useState("")
    const [ownId, setOwnId] = useState("")
    const socketRef = useRef<Socket | null>(null)
    const roomRef = useRef<Room>("geral")
    const listRef = useRef<HTMLDivElement>(null)
    const lastTyping = useRef(0)
    const typingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
    const visibleFeed = feed.filter(item => item.entry.room === room)

    useEffect(() => {
        if (!name) return

        const socket = io({ transports: ["websocket"] })
        const timers = typingTimers.current
        socketRef.current = socket

        function clearTyping(id: string) {
            clearTimeout(timers.get(id))
            timers.delete(id)
            setTyping(current => {
                const next = { ...current }
                delete next[id]
                return next
            })
        }

        function add(item: ChatFeedItem) {
            setFeed(current => [...current, item])
        }

        function connected() {
            setOwnId(socket.id ?? "")
            setIsConnected(true)
            socket.emit("chat:join", { name, room: roomRef.current })
        }

        function disconnected() {
            setIsConnected(false)
            timers.forEach(timer => clearTimeout(timer))
            timers.clear()
            setTyping({})
        }

        function receiveTyping(member: ChatMember) {
            if (member.userId === socket.id || member.room !== roomRef.current) return
            clearTimeout(timers.get(member.userId))
            setTyping(current => ({ ...current, [member.userId]: member }))
            timers.set(member.userId, setTimeout(() => clearTyping(member.userId), 3000))
        }

        function receiveMessage(entry: ChatMessage) {
            clearTyping(entry.userId)
            add({ kind: "message", entry })
        }

        function receiveJoin(entry: ChatNotice) { add({ kind: "join", entry }) }
        function receiveLeave(entry: ChatNotice) {
            clearTyping(entry.userId)
            add({ kind: "leave", entry })
        }
        function receiveImage(entry: ChatImage) {
            clearTyping(entry.userId)
            add({ kind: "image", entry })
        }

        socket.on("connect", connected)
        socket.on("disconnect", disconnected)
        socket.on("presence:list", setOnline)
        socket.on("chat:typing", receiveTyping)
        socket.on("chat:message", receiveMessage)
        socket.on("chat:joined", receiveJoin)
        socket.on("chat:left", receiveLeave)
        socket.on("chat:image", receiveImage)

        return () => {
            socket.off("connect", connected)
            socket.off("disconnect", disconnected)
            socket.off("presence:list", setOnline)
            socket.off("chat:typing", receiveTyping)
            socket.off("chat:message", receiveMessage)
            socket.off("chat:joined", receiveJoin)
            socket.off("chat:left", receiveLeave)
            socket.off("chat:image", receiveImage)
            socket.disconnect()
            socketRef.current = null
            timers.forEach(timer => clearTimeout(timer))
            timers.clear()
        }
    }, [name])

    useEffect(() => {
        const list = listRef.current
        if (list) list.scrollTop = list.scrollHeight
    }, [feed, room])

    function clearTypingTimers() {
        typingTimers.current.forEach(timer => clearTimeout(timer))
        typingTimers.current.clear()
        setTyping({})
        lastTyping.current = 0
    }

    function handleJoin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!nameDraft.trim()) return

        roomRef.current = "geral"
        setRoom("geral")
        setName(nameDraft.trim())
    }

    function handleSwitch(next: Room) {
        return () => {
            if (next === room || !socketRef.current?.connected) return
            socketRef.current.emit("chat:leave", { name, room })
            roomRef.current = next
            setRoom(next)
            clearTypingTimers()
            setImageError("")
            socketRef.current.emit("chat:join", { name, room: next })
        }
    }

    function handleLeave() {
        socketRef.current?.emit("chat:leave", { name, room })
        clearTypingTimers()
        setName("")
        setText("")
        setFeed([])
        setOnline([])
        setIsConnected(false)
        setImageError("")
    }

    function handleText(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value
        setText(value)
        if (!value.trim() || !socketRef.current?.connected) return
        const now = Date.now()
        if (now - lastTyping.current < 1500) return
        lastTyping.current = now
        socketRef.current.emit("chat:typing", { name, room })
    }

    function sendText(value: string) {
        if (!value || !socketRef.current?.connected) return
        socketRef.current.emit("chat:message", { name, room, text: value })
    }

    function handleSend(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!isConnected) return
        sendText(text.trim())
        setText("")
    }

    function handleEmoji(emoji: string) { return () => sendText(emoji) }

    function handleImage(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ""
        if (!file || !socketRef.current?.connected) return
        setImageError("")
        if (file.size > MAX_IMAGE_BYTES) {
            setImageError("A imagem deve ter até 500 KB.")
            return
        }
        if (!IMAGE_TYPE.test(file.type)) {
            setImageError("Escolha uma imagem PNG, JPEG, GIF, WebP ou AVIF.")
            return
        }
        const socket = socketRef.current
        const reader = new FileReader()
        reader.onerror = () => setImageError("Não foi possível ler a imagem.")
        reader.onload = () => {
            if (socketRef.current !== socket || !socket.connected || roomRef.current !== room || typeof reader.result !== "string") return
            socket.emit("chat:image", { name, room, filename: file.name, data: reader.result })
        }
        reader.readAsDataURL(file)
    }

    if (!name) {
        return (
            <form className="card" onSubmit={handleJoin}>
                <div className="card-body d-flex flex-column gap-3">
                    <label htmlFor="chat-name">Seu nome</label>
                    <input id="chat-name" className="form-control" value={nameDraft} maxLength={30}
                        onChange={event => setNameDraft(event.target.value)} autoFocus />
                    <button className="btn btn-primary" type="submit">Entrar na sala</button>
                </div>
            </form>
        )
    }

    const namesTyping = Object.values(typing).filter(member => member.room === room).map(member => member.name)
    const typingText = namesTyping.length < 2 ? namesTyping.join() : namesTyping.slice(0, -1).join(", ") + " e " + namesTyping.slice(-1)[0]

    return (
        <>
            <div className="card">
                <header className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <strong>Sala {room} · {name}</strong>
                    <div className="btn-group" role="group" aria-label="Salas">
                        {ROOMS.map(item => (
                            <button key={item} className={item === room ? "btn btn-primary" : "btn btn-outline-primary"}
                                type="button" aria-pressed={item === room} onClick={handleSwitch(item)} disabled={!isConnected}>
                                # {item}
                            </button>
                        ))}
                    </div>
                    <span className={isConnected ? "badge text-bg-success" : "badge text-bg-secondary"}>
                        {isConnected ? "conectado" : "conectando..."}
                    </span>
                    <button className="btn btn-outline-secondary btn-sm" type="button" onClick={handleLeave}>Sair da sala</button>
                </header>

                <div ref={listRef} className="card-body" style={{ height: "52vh", overflowY: "auto" }} role="log">
                    {!visibleFeed.length && <p className="text-muted">Nenhuma mensagem ainda.</p>}
                    {visibleFeed.map(item => {
                        const { entry } = item
                        const who = entry.userId === ownId ? "Você" : entry.name
                        const sent = time.format(entry.sentAt)
                        if (item.kind === "join" || item.kind === "leave") {
                            return (
                                <p key={entry.id} className="text-center my-2">
                                    <span className={item.kind === "join" ? "badge bg-success-subtle text-success-emphasis" : "badge bg-warning-subtle text-warning-emphasis"}>
                                        {who} {item.kind === "join" ? "entrou na sala" : "saiu da sala"} · {sent}
                                    </span>
                                </p>
                            )
                        }
                        if (item.kind === "image") {
                            return (
                                <figure key={entry.id} className="mb-2">
                                    <figcaption><small>{who} enviou uma imagem · {sent}</small></figcaption>
                                    <img src={item.entry.thumb} alt={item.entry.filename} className="img-fluid rounded" />
                                </figure>
                            )
                        }
                        const isMine = entry.userId === ownId
                        return (
                            <div key={entry.id} className={isMine ? "d-flex flex-column align-items-end mb-2" : "d-flex flex-column align-items-start mb-2"}>
                                <small className="text-muted">{who} · {sent}</small>
                                <span className={isMine ? "rounded-3 px-3 py-2 bg-primary text-white" : "rounded-3 px-3 py-2 bg-light"}>
                                    {item.entry.text}
                                </span>
                            </div>
                        )
                    })}
                </div>

                <div className="card-footer">
                    {namesTyping.length > 0 && <p role="status" className="small mb-2">{typingText} {namesTyping.length === 1 ? "está digitando…" : "estão digitando…"}</p>}
                    <div className="d-flex flex-wrap gap-2 mb-2">
                        {EMOJIS.map(emoji => (
                            <button key={emoji} className="btn btn-outline-secondary" type="button"
                                onClick={handleEmoji(emoji)} disabled={!isConnected}>{emoji}</button>
                        ))}
                        <label className="btn btn-outline-secondary mb-0">
                            📎 Imagem
                            <input type="file" accept="image/*" className="visually-hidden" onChange={handleImage} disabled={!isConnected} />
                        </label>
                    </div>
                    {imageError && <p role="alert" className="text-danger">{imageError}</p>}
                    <form className="d-flex gap-2" onSubmit={handleSend}>
                        <input aria-label="Mensagem" className="form-control" value={text} onChange={handleText}
                            placeholder="Digite uma mensagem..." maxLength={500} />
                        <button className="btn btn-primary" type="submit" disabled={!isConnected}>Enviar</button>
                    </form>
                </div>
            </div>

            <div className="card mt-3">
                <div className="card-header"><strong>Online agora ({online.length})</strong></div>
                <ul className="list-group list-group-flush">
                    {online.map(user => (
                        <li className="list-group-item d-flex justify-content-between" key={user.id}>
                            <span>{user.name}{user.id === ownId ? " (você)" : ""}</span><code>{user.ip}</code>
                        </li>
                    ))}
                </ul>
            </div>
            <LoadButton />
        </>
    )
}
