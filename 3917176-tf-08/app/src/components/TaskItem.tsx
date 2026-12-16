import type { Task } from '../types/task'

type Props = {
    task: Task
    onToggle: (id: number) => void
    onRemove: (id: number) => void
}

export function TaskItem({ task, onToggle, onRemove }: Props) {
    const handleToggle = (): void => { onToggle(task.id) }
    const handleRemove = (): void => { onRemove(task.id) }
    const itemClass = task.isDone ? 'task-item is-done' : 'task-item'
    const statusIcon = task.isDone ? '✓' : '○'

    return (
        <li className={itemClass}>
            <button type="button" className="task-toggle" onClick={handleToggle}>
                <span className="task-check">{statusIcon}</span>
                <span className="task-name">{task.name}</span>
            </button>
            <button type="button" className="task-remove" onClick={handleRemove}>
                Excluir
            </button>
        </li>
    )
}
