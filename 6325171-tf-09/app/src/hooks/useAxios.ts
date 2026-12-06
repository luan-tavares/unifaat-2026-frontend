import { isCancel } from 'axios'
import { useEffect, useState } from 'react'
import { clientApi } from '../api/clientApi'

type Result<T> = {
  url: string
  attempt: number
  data: T | null
  error: string | null
}

export function useAxios<T>(url: string | null) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)

  useEffect(() => {
    if (url === null) return

    const controller = new AbortController()
    const requestUrl = url

    async function load() {
      try {
        const response = await clientApi.get<T>(requestUrl, { signal: controller.signal })
        if (controller.signal.aborted) return
        setResult({ url: requestUrl, attempt, data: response.data, error: null })
      } catch (error: unknown) {
        if (isCancel(error) || controller.signal.aborted) return
        setResult({ url: requestUrl, attempt, data: null, error: 'Não foi possível carregar os dados.' })
      }
    }

    void load()
    return () => controller.abort()
  }, [url, attempt])

  const current = result?.url === url && result.attempt === attempt ? result : null

  function refetch() {
    setAttempt(value => value + 1)
  }

  return { data: current?.data ?? null, error: current?.error ?? null, isLoading: url !== null && !current, refetch }
}
