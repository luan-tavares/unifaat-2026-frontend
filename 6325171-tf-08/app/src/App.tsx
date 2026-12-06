import { useState } from 'react'
import { TaskForm } from './components/TaskForm'
import { TaskList } from './components/TaskList'
import type { Filter, Task } from './types'

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'done', label: 'Feitas' },
]

export function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const pending = tasks.filter(task => !task.isDone).length
  const visible = tasks.filter(task => filter === 'all' || task.isDone === (filter === 'done'))

  function handleAdd(name: string) {
    const task = { id: crypto.randomUUID(), name, isDone: false }
    setTasks(current => [...current, task])
  }

  function handleToggle(id: string) {
    setTasks(current => current.map(task => task.id === id ? { ...task, isDone: !task.isDone } : task))
  }

  function handleDelete(id: string) {
    setTasks(current => current.filter(task => task.id !== id))
  }

  function handleFilter(value: Filter) { return () => setFilter(value) }

  return (
    <main>
      <section className="stack" aria-labelledby="tasks-title">
        <h1 id="tasks-title">Minhas tarefas</h1>
        <TaskForm onAdd={handleAdd} />
        <div className="row" role="group" aria-label="Filtrar tarefas">
          {filters.map(item => (
            <button key={item.value} type="button" aria-pressed={filter === item.value}
              onClick={handleFilter(item.value)}>{item.label}</button>
          ))}
        </div>
        <p role="status">{pending} {pending === 1 ? 'pendente' : 'pendentes'}</p>
        <TaskList tasks={visible} onToggle={handleToggle} onDelete={handleDelete} />
      </section>
    </main>
  )
}
