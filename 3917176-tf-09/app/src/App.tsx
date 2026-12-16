import { useState } from 'react'
import { UserList } from './components/UserList'
import { UserTasks } from './components/UserTasks'
import type { User } from './types/models'

export function App() {
    const [selectedUser, setSelectedUser] = useState<User | null>(null)

    const handleSelectUser = (user: User): void => {
        setSelectedUser(user)
    }

    const handleClearUser = (): void => {
        setSelectedUser(null)
    }

    return (
        <main className="layout">
            <header className="topbar">
                <div>
                    <h1>TF-09 · Usuários e Tasks</h1>
                    <p className="muted">React: useRef, useEffect e custom hook useAxios</p>
                </div>
                {selectedUser && (
                    <button type="button" className="secondary" onClick={handleClearUser}>
                        Limpar seleção
                    </button>
                )}
            </header>
            <div className="grid">
                <UserList selectedUserId={selectedUser?.id ?? null} onSelectUser={handleSelectUser} />
                <UserTasks user={selectedUser} />
            </div>
        </main>
    )
}

export default App
