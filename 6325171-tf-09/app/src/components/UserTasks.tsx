import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { clientApi } from '../api/clientApi'
import { useAxios } from '../hooks/useAxios'
import type { PaginatedResponse, Task, User } from '../types'

type Props = { user: User | null; onClear: () => void; responses: RefObject<number> }

export function UserTasks({ user, onClear, responses }: Props) {
  const field = useRef<HTMLInputElement>(null)
  const [filter, setFilter] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const url = user ? `/users/${user.id}/tasks?page=1&limit=20` : null
  const { data, error, isLoading, refetch } = useAxios<PaginatedResponse<Task>>(url)

  useEffect(() => { field.current?.focus() }, [])
  useEffect(() => { if (data) responses.current += 1 }, [data, responses])
  useEffect(() => {
    document.title = user ? `${user.name} · ${data?.total ?? 0} tasks` : 'Tarefas por usuário'
    return () => { document.title = 'Tarefas por usuário' }
  }, [user, data?.total])

  function handleClearFilter() {
    setFilter('')
    field.current?.focus()
  }

  function handleShowResponses() { console.info('Respostas de tarefas recebidas:', responses.current) }

  function handleToggle(task: Task) {
    return async () => {
      if (!user || isSaving) return
      setIsSaving(true)
      setSaveError('')
      try {
        await clientApi.put<Task>(`/users/${user.id}/tasks/${task.id}`, { is_done: !task.is_done })
        refetch()
      } catch {
        setSaveError('Não foi possível salvar a tarefa.')
      } finally {
        setIsSaving(false)
      }
    }
  }

  if (!user) return <section><h2>Tarefas</h2><p>Escolha um usuário para ver suas tarefas.</p></section>

  const visible = data?.data.filter(task => task.name.toLowerCase().includes(filter.trim().toLowerCase())) ?? []

  return (
    <section className="stack" aria-labelledby="user-tasks-title">
      <div className="row">
        <h2 id="user-tasks-title">Tarefas de {user.name}</h2>
        <button onClick={onClear}>Desmarcar usuário</button>
      </div>
      <label htmlFor="task-filter">Filtrar por nome</label>
      <div className="row">
        <input id="task-filter" ref={field} value={filter} onChange={event => setFilter(event.target.value)} />
        <button onClick={handleClearFilter}>Limpar</button>
      </div>
      {isLoading && <p role="status">Carregando...</p>}
      {isSaving && <p role="status">Salvando...</p>}
      {error && <div role="alert">{error} <button onClick={refetch}>Tentar de novo</button></div>}
      {saveError && <p role="alert">{saveError}</p>}
      {data && visible.length === 0 && <p>Nenhuma tarefa encontrada.</p>}
      {data && visible.length > 0 && (
        <ul>
          {visible.map(task => (
            <li key={task.id}>
              <label className={task.is_done ? 'task is-done' : 'task'}>
                <input type="checkbox" checked={task.is_done} disabled={isSaving} onChange={handleToggle(task)} />
                {task.name}
              </label>
            </li>
          ))}
        </ul>
      )}
      <div><button onClick={handleShowResponses}>Mostrar</button></div>
    </section>
  )
}
