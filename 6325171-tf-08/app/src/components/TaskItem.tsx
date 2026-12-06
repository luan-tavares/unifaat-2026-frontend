import type { Task } from '../types'

type Props = { task: Task; onToggle: (id: string) => void; onDelete: (id: string) => void }

export function TaskItem({ task, onToggle, onDelete }: Props) {
  function handleToggle() { onToggle(task.id) }
  function handleDelete() { onDelete(task.id) }

  return (
    <li className="row">
      <label className={task.isDone ? 'task is-done' : 'task'}>
        <input type="checkbox" checked={task.isDone} onChange={handleToggle} />
        {task.name}
      </label>
      <button type="button" aria-label={`Excluir ${task.name}`} onClick={handleDelete}>Excluir</button>
    </li>
  )
}
