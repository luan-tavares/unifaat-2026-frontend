import { useState } from 'react'
import type { FormEvent } from 'react'

type Props = { onAdd: (name: string) => void }

export function TaskForm({ onAdd }: Props) {
  const [name, setName] = useState('')

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const taskName = name.trim()
    if (!taskName) return
    onAdd(taskName)
    setName('')
  }

  return (
    <form className="stack" onSubmit={handleAdd}>
      <label htmlFor="task-name">Nome da tarefa</label>
      <div className="row">
        <input id="task-name" value={name} onChange={event => setName(event.target.value)} />
        <button className="primary" type="submit" disabled={!name.trim()}>Adicionar</button>
      </div>
    </form>
  )
}
