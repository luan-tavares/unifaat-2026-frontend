import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent, MouseEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import type {
    ChatFeedItem,
    ChatImage,
    ChatImageUpload,
    ChatJoin,
    ChatLeave,
    ChatMessage,
    ChatRoom,
    ChatTyping,
    OnlineUser,
} from "../types/chat"
import { LoadButton } from "./LoadButton"

// Os botões de reação: clicar manda o emoji como mensagem
const EMOJIS = [
    { emoji: "🔥", label: "fogo" },
    { emoji: "💣", label: "bomba" },
    { emoji: "😉", label: "piscar" },
    { emoji: "💧", label: "água" },
    { emoji: "🎉", label: "festa" },
]

// TF10: as salas, o intervalo mínimo entre dois chat:typing, quanto tempo o aviso fica sem novo chat:typing
// e o tamanho máximo da imagem
const ROOMS: ChatRoom[] = ["geral", "dev"]
const DEFAULT_ROOM: ChatRoom = "geral"
const TYPING_THROTTLE_MS = 1500
const TYPING_TIMEOUT_MS = 3000
const MAX_IMAGE_BYTES = 500 * 1024

function formatTime(sentAt: number): string {
    return new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

// A sala de cada item do feed: o feed guarda todas as salas e a tela filtra pela sala atual
function roomOfItem(item: ChatFeedItem): ChatRoom {
    if (item.kind === "message") return item.message.room
    if (item.kind === "join") return item.join.room
    if (item.kind === "leave") return item.leave.room
    return item.image.room
}

// "ana está digitando…" / "ana e beto estão digitando…" / "ana, beto e caio estão digitando…"
function formatTyping(names: string[]): string {
    if (names.length === 1) {
        return `${names[0]} está digitando…`
    }

    const firsts = names.slice(0, -1).join(", ")
    const last = names[names.length - 1]
    return `${firsts} e ${last} estão digitando…`
}

// O chat (sem login): primeiro o nome, depois a sala. As mensagens chegam pelo túnel WebSocket
// (nginx → websocket → RabbitMQ) e o React só mostra o estado.
export function ChatApp() {
    const [nameDraft, setNameDraft] = useState("")
    const [name, setName] = useState("")
    const [isJoined, setIsJoined] = useState(false)
    const [room, setRoom] = useState<ChatRoom>(DEFAULT_ROOM)
    const [feed, setFeed] = useState<ChatFeedItem[]>([])
    const [text, setText] = useState("")
    const [isConnected, setIsConnected] = useState(false)
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [typingNames, setTypingNames] = useState<string[]>([])
    const [isSendingImage, setIsSendingImage] = useState(false)
    const [imageError, setImageError] = useState<string | null>(null)

    // Referências: o socket vive no heap (não renderiza) e o fim da lista é um elemento do HTML
    const socketRef = useRef<Socket | null>(null)
    const listRef = useRef<HTMLDivElement>(null)
    // A sala atual também numa ref: o handler de (re)conexão do efeito lê a sala sem precisar reabrir o túnel
    const roomRef = useRef<ChatRoom>(DEFAULT_ROOM)
    // Horário do último chat:typing enviado (no máximo 1 a cada 1,5 s)
    const lastTypingAtRef = useRef(0)
    // Um timer por pessoa digitando: some sozinho depois de 3 s sem novo chat:typing
    const typingTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

    // Efeito 1: depois de entrar na sala, abre o túnel; a limpeza fecha a conexão e os timers do "digitando"
    useEffect(() => {
        if (!isJoined) {
            return
        }

        const typingTimers = typingTimersRef.current

        // Só WebSocket (sem polling): o nginx reparte as conexões entre as réplicas sem precisar de sticky
        const socket = io({ transports: ["websocket"] })

        // Ao conectar (e ao reconectar) o client diz o nome e a sala: o servidor põe o socket na sala
        const aoConectar = () => {
            setIsConnected(true)
            socket.emit("chat:join", { name, room: roomRef.current })
        }
        const aoDesconectar = () => setIsConnected(false)

        const pararDeDigitar = (who: string) => {
            clearTimeout(typingTimers.get(who))
            typingTimers.delete(who)
            setTypingNames(current => current.filter(item => item !== who))
        }

        const aoReceber = (message: ChatMessage) => {
            setFeed(current => [...current, { kind: "message", message }])
            // A mensagem dessa pessoa chegou: o aviso de "digitando" dela some
            pararDeDigitar(message.name)
        }
        const aoEntrarAlguem = (join: ChatJoin) => setFeed(current => [...current, { kind: "join", join }])
        const aoSairAlguem = (leave: ChatLeave) => setFeed(current => [...current, { kind: "leave", leave }])
        const aoReceberOnline = (users: OnlineUser[]) => setOnline(users)

        const aoAlguemDigitar = (typing: ChatTyping) => {
            // Nunca mostra o próprio "digitando", nem o de uma sala que acabamos de deixar
            if (typing.name === name || typing.room !== roomRef.current) {
                return
            }

            clearTimeout(typingTimers.get(typing.name))
            setTypingNames(current => current.includes(typing.name) ? current : [...current, typing.name])
            typingTimers.set(typing.name, setTimeout(() => pararDeDigitar(typing.name), TYPING_TIMEOUT_MS))
        }

        // A imagem só chega DEPOIS de o worker processar (exchange results → websocket → sala)
        const aoReceberImagem = (image: ChatImage) => {
            setFeed(current => [...current, { kind: "image", image }])

            if (image.name === name) {
                setIsSendingImage(false)
            }
        }

        socket.on("connect", aoConectar)
        socket.on("disconnect", aoDesconectar)
        socket.on("chat:message", aoReceber)
        socket.on("chat:joined", aoEntrarAlguem)
        socket.on("chat:left", aoSairAlguem)
        socket.on("chat:typing", aoAlguemDigitar)
        socket.on("chat:image", aoReceberImagem)
        socket.on("presence:list", aoReceberOnline)

        socketRef.current = socket

        return () => {
            socket.off("connect", aoConectar)
            socket.off("disconnect", aoDesconectar)
            socket.off("chat:message", aoReceber)
            socket.off("chat:joined", aoEntrarAlguem)
            socket.off("chat:left", aoSairAlguem)
            socket.off("chat:typing", aoAlguemDigitar)
            socket.off("chat:image", aoReceberImagem)
            socket.off("presence:list", aoReceberOnline)
            socket.disconnect()

            for (const timer of typingTimers.values()) {
                clearTimeout(timer)
            }
            typingTimers.clear()
        }
    }, [isJoined, name])

    // Efeito 2: depois de a tela atualizar com a mensagem nova, rola só a caixa do chat até o fim
    // (scrollIntoView rolaria a janela inteira, por isso rolamos o próprio container)
    useEffect(() => {
        const list = listRef.current
        if (!list) return
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
    }, [feed, room])

    // Limpa os avisos de "digitando" (troca de sala ou saída): cancela os timers e esvazia a lista
    function limparDigitando() {
        for (const timer of typingTimersRef.current.values()) {
            clearTimeout(timer)
        }
        typingTimersRef.current.clear()
        setTypingNames([])
    }

    // Entrar: guarda o nome e liga o efeito do túnel (sempre começa na sala geral)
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

    function aoMudarNome(event: ChangeEvent<HTMLInputElement>) {
        setNameDraft(event.target.value)
    }

    // Digitar: atualiza o campo e avisa a sala, mas no máximo 1 vez a cada 1,5 s (não a cada tecla)
    function aoDigitar(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value
        setText(value)

        if (!value.trim() || !isConnected) {
            return
        }

        const now = Date.now()

        if (now - lastTypingAtRef.current < TYPING_THROTTLE_MS) {
            return
        }

        lastTypingAtRef.current = now
        socketRef.current?.emit("chat:typing", { name, room })
    }

    // Enviar: emite pelo túnel e limpa o campo; a mensagem só aparece quando VOLTA do exchange
    function aoEnviar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const trimmed = text.trim()

        if (!trimmed || !isConnected) {
            return
        }

        socketRef.current?.emit("chat:message", { name, room, text: trimmed })
        setText("")
        lastTypingAtRef.current = 0
    }

    // Clique no emoji: o handler lê qual foi (data-emoji) e emite pelo túnel, igual ao envio do texto
    function aoClicarEmoji(event: MouseEvent<HTMLButtonElement>) {
        const emoji = event.currentTarget.dataset.emoji

        if (!emoji || !isConnected) {
            return
        }

        socketRef.current?.emit("chat:message", { name, room, text: emoji })
    }

    // Trocar de sala: chat:leave na antiga e chat:join na nova (o socket continua o mesmo)
    function aoTrocarSala(event: MouseEvent<HTMLButtonElement>) {
        const nextRoom = ROOMS.find(item => item === event.currentTarget.dataset.room)

        if (!nextRoom || nextRoom === room || !isConnected) {
            return
        }

        socketRef.current?.emit("chat:leave", { name, room })
        socketRef.current?.emit("chat:join", { name, room: nextRoom })

        roomRef.current = nextRoom
        setRoom(nextRoom)
        limparDigitando()
        setIsSendingImage(false)
        setImageError(null)
    }

    // Sair da sala: avisa (chat:leave) e volta para a tela do nome; o efeito fecha o túnel na limpeza
    function aoSairDaSala() {
        socketRef.current?.emit("chat:leave", { name, room })

        limparDigitando()
        setIsJoined(false)
        setIsConnected(false)
        setFeed([])
        setText("")
        setIsSendingImage(false)
        setImageError(null)
        roomRef.current = DEFAULT_ROOM
        setRoom(DEFAULT_ROOM)
    }

    // Imagem: valida o tamanho (até 500 KB), lê com FileReader (dataURL) e emite chat:image.
    // Quem processa é o worker: a imagem só aparece no feed quando o resultado volta.
    function aoEscolherImagem(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget
        const file = input.files?.[0]

        // Limpa o campo para permitir escolher o mesmo arquivo de novo
        input.value = ""

        if (!file || !isConnected) {
            return
        }

        if (!file.type.startsWith("image/")) {
            setImageError("Escolha um arquivo de imagem.")
            return
        }

        if (file.size > MAX_IMAGE_BYTES) {
            setImageError(`A imagem tem ${Math.ceil(file.size / 1024)} KB: o limite é 500 KB.`)
            return
        }

        setImageError(null)

        const reader = new FileReader()

        reader.onload = () => {
            if (typeof reader.result !== "string") {
                setImageError("Não foi possível ler a imagem.")
                return
            }

            const upload: ChatImageUpload = { name, room, filename: file.name, data: reader.result }

            socketRef.current?.emit("chat:image", upload)
            setIsSendingImage(true)
        }

        reader.onerror = () => setImageError("Não foi possível ler a imagem.")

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
                        onChange={aoMudarNome}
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
    const roomFeed = feed.filter(item => roomOfItem(item) === room)
    const imageButtonClass = isConnected && !isSendingImage ? "" : "disabled"

    return (
        <>
        <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                    <strong>Sala #{room} · {name}</strong>
                    <span className={`badge ${statusClass}`}>{statusLabel}</span>
                </div>

                <div className="d-flex align-items-center gap-2">
                    <div className="btn-group" role="group" aria-label="Salas">
                        {ROOMS.map(item => (
                            <button
                                key={item}
                                type="button"
                                className={`btn btn-sm ${item === room ? "btn-primary" : "btn-outline-primary"}`}
                                data-room={item}
                                aria-pressed={item === room}
                                disabled={!isConnected}
                                onClick={aoTrocarSala}
                            >
                                # {item}
                            </button>
                        ))}
                    </div>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={aoSairDaSala}>
                        Sair da sala
                    </button>
                </div>
            </div>

            <div ref={listRef} className="card-body" style={{ height: "55vh", overflowY: "auto" }}>
                {roomFeed.length === 0 && <p className="text-muted">Nenhuma mensagem ainda. Escreva a primeira.</p>}

                {roomFeed.map(item => {
                    if (item.kind === "join") {
                        const who = item.join.name === name ? "Você" : item.join.name

                        return (
                            <p key={`join-${item.join.room}-${item.join.sentAt}-${item.join.name}`} className="text-center my-2">
                                {/* Mensagem de sistema: cor própria (verde), diferente das bolhas dos participantes */}
                                <span className="badge rounded-pill bg-success-subtle text-success-emphasis fw-normal px-3 py-2">
                                    ➜ {who} entrou na sala · {formatTime(item.join.sentAt)}
                                </span>
                            </p>
                        )
                    }

                    if (item.kind === "leave") {
                        return (
                            <p key={`leave-${item.leave.room}-${item.leave.sentAt}-${item.leave.name}`} className="text-center my-2">
                                {/* "saiu": outra cor (amarelo), para não confundir com o "entrou" */}
                                <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis fw-normal px-3 py-2">
                                    ⬅ {item.leave.name} saiu da sala · {formatTime(item.leave.sentAt)}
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
                                <small className="text-muted">
                                    {isMine ? "você enviou" : `${image.name} enviou`} uma imagem · {formatTime(image.sentAt)}
                                </small>
                                <img
                                    src={image.thumb}
                                    alt={image.filename}
                                    title={image.filename}
                                    className="rounded-3 border"
                                    style={{ maxWidth: "240px", maxHeight: "240px", objectFit: "cover" }}
                                />
                            </div>
                        )
                    }

                    const message = item.message
                    const isMine = message.name === name
                    const align = isMine ? "align-items-end" : "align-items-start"
                    const bubble = isMine ? "bg-primary text-white" : "bg-light"
                    const isEmoji = EMOJIS.some(emojiItem => emojiItem.emoji === message.text)
                    const size = isEmoji ? "fs-1" : ""

                    return (
                        <div key={`${message.sentAt}-${message.name}-${message.text}`} className={`d-flex flex-column ${align} mb-2`}>
                            <small className="text-muted">{isMine ? "você" : message.name} · {formatTime(message.sentAt)}</small>
                            <span className={`rounded-3 px-3 py-2 ${bubble} ${size}`} style={{ maxWidth: "75%" }}>{message.text}</span>
                        </div>
                    )
                })}

            </div>

            <div className="card-footer d-flex gap-2 pb-0 border-top-0 flex-wrap align-items-center">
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

                {/* TF10: o input de arquivo fica escondido dentro do label, que tem cara de botão */}
                <label className={`btn btn-outline-secondary ${imageButtonClass}`}>
                    📎 imagem
                    <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={!isConnected || isSendingImage}
                        onChange={aoEscolherImagem}
                    />
                </label>
                {isSendingImage && <small className="text-muted">Imagem na fila: aguardando o worker processar…</small>}
                {imageError !== null && <small className="text-danger" role="alert">{imageError}</small>}
            </div>

            {/* Aviso de "digitando": só de outras pessoas, some sozinho em 3 s */}
            <div className="card-footer border-top-0 py-0" style={{ minHeight: "1.5rem" }}>
                {typingNames.length > 0 && <small className="text-muted fst-italic">{formatTyping(typingNames)}</small>}
            </div>

            <form className="card-footer d-flex gap-2 border-top-0" onSubmit={aoEnviar}>
                <input
                    className="form-control"
                    value={text}
                    onChange={aoDigitar}
                    placeholder="Digite uma mensagem..."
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
