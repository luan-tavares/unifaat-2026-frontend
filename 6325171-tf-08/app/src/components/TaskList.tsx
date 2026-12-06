import { TaskItem } from './TaskItem'
import type { Task } from '../types'

type Props = { tasks: Task[]; onToggle: (id: string) => void; onDelete: (id: string) => void }

export function TaskList({ tasks, onToggle, onDelete }: Props) {
  if (!tasks.length) return <p>Nenhuma task</p>

  return (
    <ul>
      {tasks.map(task => <TaskItem key={task.id} task={task} onToggle={onToggle} onDelete={onDelete} />)}
    </ul>
  )
}
