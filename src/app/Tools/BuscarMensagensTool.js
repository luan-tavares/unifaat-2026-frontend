import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatMessageService from '../Services/ChatMessageService.js'

export default createTool({
    name: 'buscar_mensagens',
    description:
        'Busca mensagens do chat da turma no PostgreSQL que contenham uma palavra ou trecho específico, sem diferenciar maiúsculas e minúsculas. Use quando o usuário perguntar se alguém comentou sobre um assunto, tema ou palavra-chave no chat (ex.: "docker", "redis", "prova"). Não use para listar apenas as mensagens mais recentes sem filtro de texto (para isso existe a Tool ultimas_mensagens) nem para perguntas de conhecimento geral fora do chat. Devolve uma lista JSON com autor, mensagem e horário, da mais recente para a mais antiga, ou uma lista vazia se nada for encontrado.',
    input: {
        termo: z
            .string()
            .trim()
            .min(1, 'Informe uma palavra ou trecho para buscar.')
            .describe('Palavra ou trecho a procurar nas mensagens do chat, sem diferenciar maiúsculas e minúsculas (ex.: "docker", "redis", "prova").'),
        limite: z
            .number()
            .int()
            .min(1)
            .max(50)
            .default(10)
            .describe('Quantidade máxima de mensagens a devolver (inteiro de 1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => {
        const termoLimpo = termo.trim()
        const isTermoVazio = termoLimpo.length === 0

        if (isTermoVazio) {
            throw new Error('O argumento "termo" não pode estar vazio.')
        }

        return ChatMessageService.buscarPorTermo(termoLimpo, limite)
    }
})
