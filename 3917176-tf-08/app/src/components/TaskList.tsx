import type { Task } from '../types/task'
import { TaskItem } from './TaskItem'

type Props = {
    tasks: Task[]
    onToggle: (id: number) => void
    onRemove: (id: number) => void
}

export function TaskList({ tasks, onToggle, onRemove }: Props) {
    if (tasks.length === 0) {
        return <p className="empty-state">Nenhuma task</p>
    }

    return (
        <ul className="task-list">
            {tasks.map((task) => (
                <TaskItem key={task.id} task={task} onToggle={onToggle} onRemove={onRemove} />
            ))}
        </ul>
    )
}
