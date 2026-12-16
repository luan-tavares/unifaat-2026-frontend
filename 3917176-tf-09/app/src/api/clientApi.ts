import axios from 'axios'

const API_BASE_URL = 'http://localhost:8080'

export const clientApi = axios.create({
    baseURL: API_BASE_URL
})

export function getRequestErrorMessage(err: unknown): string {
    if (axios.isAxiosError(err)) {
        return err.message
    }
    if (err instanceof Error) {
        return err.message
    }
    return 'Erro inesperado ao consultar a API.'
}
