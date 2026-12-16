import { useState } from 'react'
import { useAxios } from '../hooks/useAxios'
import type { User, UsersPage } from '../types/models'

const USERS_PER_PAGE = 5

type UserItemProps = {
    user: User
    isSelected: boolean
    onSelect: (user: User) => void
}

function UserItem({ user, isSelected, onSelect }: UserItemProps) {
    const handleChoose = (): void => {
        onSelect(user)
    }

    return (
        <li className={isSelected ? 'item selected' : 'item'}>
            <button type="button" className="item-btn" onClick={handleChoose}>
                <strong>{user.name}</strong>
                <span className="muted">{user.email}</span>
                {user.job_title && <span className="tag">{user.job_title}</span>}
            </button>
        </li>
    )
}

type Props = {
    selectedUserId: number | null
    onSelectUser: (user: User) => void
}

export function UserList({ selectedUserId, onSelectUser }: Props) {
    const [page, setPage] = useState<number>(1)
    const url = `/users?page=${page}&limit=${USERS_PER_PAGE}`
    const { data, error, isLoading, refetch } = useAxios<UsersPage>(url)

    const handlePreviousPage = (): void => {
        setPage((current) => Math.max(1, current - 1))
    }

    const handleNextPage = (): void => {
        if (!data || data.next === null) {
            return
        }
        setPage(data.next)
    }

    const handleRetry = (): void => {
        refetch()
    }

    const isPrevDisabled = page <= 1 || isLoading
    const isNextDisabled = !data || data.next === null || isLoading

    return (
        <section className="panel">
            <div className="panel-head">
                <h2>Usuários</h2>
                {data && <span className="muted">Pág. {data.page} · {data.total} no total</span>}
            </div>
            {isLoading && <p className="status">Carregando...</p>}
            {error && (
                <div className="error-box">
                    <p>{error}</p>
                    <button type="button" onClick={handleRetry}>Tentar de novo</button>
                </div>
            )}
            {data && (
                <ul className="list">
                    {data.data.map((user) => (
                        <UserItem
                            key={user.id}
                            user={user}
                            isSelected={user.id === selectedUserId}
                            onSelect={onSelectUser}
                        />
                    ))}
                </ul>
            )}
            <div className="pager">
                <button type="button" className="secondary" disabled={isPrevDisabled} onClick={handlePreviousPage}>Anterior</button>
                <button type="button" disabled={isNextDisabled} onClick={handleNextPage}>Próxima</button>
            </div>
        </section>
    )
}
