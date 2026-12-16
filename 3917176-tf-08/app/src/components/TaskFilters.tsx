import type { Filter } from '../types/task'

type Props = {
    activeFilter: Filter
    onSelectFilter: (filter: Filter) => void
}

export function TaskFilters({ activeFilter, onSelectFilter }: Props) {
    const isAll = activeFilter === 'all'
    const isPending = activeFilter === 'pending'
    const isDone = activeFilter === 'done'

    const handleSelectAll = (): void => { onSelectFilter('all') }
    const handleSelectPending = (): void => { onSelectFilter('pending') }
    const handleSelectDone = (): void => { onSelectFilter('done') }

    return (
        <div className="task-filters">
            <button type="button" className={isAll ? 'active' : ''} onClick={handleSelectAll}>
                Todas
            </button>
            <button type="button" className={isPending ? 'active' : ''} onClick={handleSelectPending}>
                Pendentes
            </button>
            <button type="button" className={isDone ? 'active' : ''} onClick={handleSelectDone}>
                Feitas
            </button>
        </div>
    )
}
