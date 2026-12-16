import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { clientApi, getRequestErrorMessage } from '../api/clientApi'
import { useAxios } from '../hooks/useAxios'
import type { Task, TasksPage, User } from '../types/models'

const TASKS_LIMIT = 20
const DEFAULT_TITLE = 'TF-09 · Usuários e Tasks'

type TaskItemProps = {
    task: Task
    isSaving: boolean
    onToggle: (task: Task) => void
}

function TaskItem({ task, isSaving, onToggle }: TaskItemProps) {
    const handleToggle = (): void => {
        onToggle(task)
    }

    return (
        <li className={task.is_done ? 'item done' : 'item'}>
            <button type="button" className="item-btn task-btn" disabled={isSaving} onClick={handleToggle}>
                <span>{task.is_done ? '✓' : '○'} {task.name}</span>
                <span className="tag">{task.is_done ? 'Feita' : 'Pendente'}</span>
            </button>
        </li>
    )
}

type Props = {
    user: User | null
}

export function UserTasks({ user }: Props) {
    const url = user ? `/users/${user.id}/tasks?page=1&limit=${TASKS_LIMIT}` : null
    const { data, error, isLoading, refetch } = useAxios<TasksPage>(url)
    const [filterText, setFilterText] = useState<string>('')
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [saveError, setSaveError] = useState<string | null>(null)
    const filterInputRef = useRef<HTMLInputElement>(null)
    const responsesCountRef = useRef<number>(0)
    const counterOutputRef = useRef<HTMLSpanElement>(null)

    useEffect(() => {
        filterInputRef.current?.focus()
    }, [])

    useEffect(() => {
        if (!data) {
            return
        }
        responsesCountRef.current += 1
    }, [data])

    useEffect(() => {
        setSaveError(null)
    }, [user?.id])

    useEffect(() => {
        if (!user) {
            document.title = DEFAULT_TITLE
            return
        }
        if (!data) {
            document.title = `${user.name} · Carregando...`
            return
        }
        document.title = `${user.name} · ${data.data.length} tasks`
        return () => {
            document.title = DEFAULT_TITLE
        }
    }, [user, data])

    const handleFilterChange = (event: ChangeEvent<HTMLInputElement>): void => {
        setFilterText(event.target.value)
    }

    const handleClearFilter = (): void => {
        setFilterText('')
        filterInputRef.current?.focus()
    }

    const handleShowResponses = (): void => {
        const count = responsesCountRef.current
        console.log(`[Bastidor useRef] Respostas de tasks recebidas: ${count}`)
        if (counterOutputRef.current) {
            counterOutputRef.current.textContent = `Respostas recebidas: ${count}`
        }
    }

    const handleRetry = (): void => {
        refetch()
    }

    const handleToggleTask = async (task: Task): Promise<void> => {
        if (!user) {
            return
        }
        setIsSaving(true)
        setSaveError(null)
        try {
            await clientApi.put<Task>(`/users/${user.id}/tasks/${task.id}`, {
                is_done: !task.is_done
            })
            refetch()
        } catch (err: unknown) {
            setSaveError(getRequestErrorMessage(err))
        } finally {
            setIsSaving(false)
        }
    }

    const normalizedFilter = filterText.trim().toLowerCase()
    const visibleTasks = data
        ? data.data.filter((task) => task.name.toLowerCase().includes(normalizedFilter))
        : []

    return (
        <section className="panel">
            <div className="panel-head">
                <h2>{user ? `Tasks de ${user.name}` : 'Tasks'}</h2>
                <div className="row">
                    <button type="button" className="secondary" onClick={handleShowResponses}>Mostrar</button>
                    <span ref={counterOutputRef} className="muted" />
                </div>
            </div>
            <div className="row">
                <input ref={filterInputRef} value={filterText} onChange={handleFilterChange} placeholder="Filtrar tasks por nome..." />
                <button type="button" className="secondary" onClick={handleClearFilter}>Limpar</button>
            </div>
            {!user && <p className="muted">Escolha um usuário ao lado para carregar as tasks.</p>}
            {isLoading && <p className="status">Carregando...</p>}
            {isSaving && <p className="status">Salvando...</p>}
            {saveError && <p className="error-box">{saveError}</p>}
            {error && (
                <div className="error-box">
                    <p>{error}</p>
                    <button type="button" onClick={handleRetry}>Tentar de novo</button>
                </div>
            )}
            {data && (
                <ul className="list">
                    {visibleTasks.map((task) => (
                        <TaskItem key={task.id} task={task} isSaving={isSaving} onToggle={handleToggleTask} />
                    ))}
                </ul>
            )}
            {data && visibleTasks.length === 0 && <p className="muted">Nenhuma task encontrada para este filtro.</p>}
        </section>
    )
}
