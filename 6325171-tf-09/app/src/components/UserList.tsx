import { useState } from 'react'
import type { PaginatedResponse, User } from '../types'
import { useAxios } from '../hooks/useAxios'

type Props = { chosenId: number | null; onChoose: (user: User) => void }

export function UserList({ chosenId, onChoose }: Props) {
  const [page, setPage] = useState(1)
  const { data, error, isLoading, refetch } = useAxios<PaginatedResponse<User>>(`/users?page=${page}&limit=5`)

  function handleChoose(user: User) { return () => onChoose(user) }
  function handlePrevious() { setPage(current => Math.max(1, current - 1)) }
  function handleNext() {
    if (data?.next == null) return
    setPage(data.next)
  }

  return (
    <section className="stack" aria-labelledby="users-title">
      <h2 id="users-title">Usuários</h2>
      {isLoading && <p role="status">Carregando...</p>}
      {error && <div role="alert">{error} <button onClick={refetch}>Tentar de novo</button></div>}
      {data && (
        <ul>
          {data.data.map(user => (
            <li className="stack" key={user.id}>
              <button aria-pressed={chosenId === user.id} onClick={handleChoose(user)}>{user.name}</button>
              <small>{user.email}{user.job_title ? ` · ${user.job_title}` : ''}</small>
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <button disabled={page <= 1} onClick={handlePrevious}>Anterior</button>
        <span>Página {page}</span>
        <button disabled={data?.next == null} onClick={handleNext}>Próxima</button>
      </div>
    </section>
  )
}
