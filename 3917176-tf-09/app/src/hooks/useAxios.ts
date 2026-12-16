import { useEffect, useState } from 'react'
import axios from 'axios'
import { clientApi, getRequestErrorMessage } from '../api/clientApi'

type UseAxiosResult<T> = {
    data: T | null
    error: string | null
    isLoading: boolean
    refetch: () => void
}

export function useAxios<T>(url: string | null): UseAxiosResult<T> {
    const [data, setData] = useState<T | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [attempt, setAttempt] = useState<number>(0)

    const refetch = (): void => {
        setAttempt((current) => current + 1)
    }

    useEffect(() => {
        if (url === null) {
            setData(null)
            setError(null)
            setIsLoading(false)
            return
        }

        const controller = new AbortController()
        const requestUrl = url

        async function fetchData(): Promise<void> {
            setIsLoading(true)
            setError(null)
            setData(null)
            try {
                const response = await clientApi.get<T>(requestUrl, {
                    signal: controller.signal
                })
                if (controller.signal.aborted) {
                    return
                }
                setData(response.data)
            } catch (err: unknown) {
                if (axios.isCancel(err)) {
                    return
                }
                setError(getRequestErrorMessage(err))
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false)
                }
            }
        }

        fetchData()
        return () => { controller.abort() }
    }, [url, attempt])

    return { data, error, isLoading, refetch }
}
