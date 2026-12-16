import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

type Props = {
    onAdd: (name: string) => void
}

export function TaskForm({ onAdd }: Props) {
    const [name, setName] = useState<string>('')

    const handleNameChange = (event: ChangeEvent<HTMLInputElement>): void => {
        setName(event.target.value)
    }

    const handleAdd = (): void => {
        const trimmedName = name.trim()
        if (!trimmedName) {
            return
        }
        onAdd(trimmedName)
        setName('')
    }

    const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
        event.preventDefault()
        handleAdd()
    }

    return (
        <form className="task-form" onSubmit={handleSubmit}>
            <input
                type="text"
                placeholder="Digite o nome da task..."
                value={name}
                onChange={handleNameChange}
            />
            <button type="button" onClick={handleAdd}>
                Adicionar
            </button>
        </form>
    )
}
