import { useState } from 'react'
import type { Filter, Task } from './types/task'
import { TaskForm } from './components/TaskForm'
import { TaskFilters } from './components/TaskFilters'
import { TaskList } from './components/TaskList'

function filterTasks(tasks: Task[], filter: Filter): Task[] {
    if (filter === 'pending') {
        return tasks.filter((task) => !task.isDone)
    }
    if (filter === 'done') {
        return tasks.filter((task) => task.isDone)
    }
    return tasks
}

export default function App() {
    const [tasks, setTasks] = useState<Task[]>([])
    const [filter, setFilter] = useState<Filter>('all')
    const [nextId, setNextId] = useState<number>(1)

    const handleAdd = (name: string): void => {
        const newTask: Task = { id: nextId, name, isDone: false }
        setTasks((current) => [...current, newTask])
        setNextId((current) => current + 1)
    }

    const handleToggle = (id: number): void => {
        setTasks((current) =>
            current.map((task) => (task.id === id ? { ...task, isDone: !task.isDone } : task))
        )
    }

    const handleRemove = (id: number): void => {
        setTasks((current) => current.filter((task) => task.id !== id))
    }

    const handleSelectFilter = (nextFilter: Filter): void => {
        setFilter(nextFilter)
    }

    const pendingCount = tasks.filter((task) => !task.isDone).length
    const visibleTasks = filterTasks(tasks, filter)

    return (
        <main className="app-container">
            <header className="app-header">
                <h1>Lista de Tasks</h1>
                <span className="pending-badge">{pendingCount} pendente(s)</span>
            </header>
            <TaskForm onAdd={handleAdd} />
            <TaskFilters activeFilter={filter} onSelectFilter={handleSelectFilter} />
            <TaskList tasks={visibleTasks} onToggle={handleToggle} onRemove={handleRemove} />
        </main>
    )
}
