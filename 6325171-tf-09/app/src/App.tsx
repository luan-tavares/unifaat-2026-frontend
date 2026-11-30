import { useRef, useState } from 'react'
import { UserList } from './components/UserList'
import { UserTasks } from './components/UserTasks'
import type { User } from './types'

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const responses = useRef(0)

  function handleClear() { setUser(null) }

  return (
    <main>
      <h1>Tarefas por usuário</h1>
      <div className="split">
        <UserList chosenId={user?.id ?? null} onChoose={setUser} />
        <UserTasks key={user?.id ?? 'unselected'} user={user} onClear={handleClear} responses={responses} />
      </div>
    </main>
  )
}
