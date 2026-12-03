import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageSearchService from '../Services/MessageSearchService.js'

/**
 * A Tool só valida a entrada (zod) e delega: a consulta mora no MessageSearchService.
 */
export default createTool({
    name: 'buscar_mensagens',
    description:
        'Procura no histórico do chat da turma as mensagens que contêm uma palavra ou trecho, ' +
        'sem diferenciar maiúsculas de minúsculas. ' +
        'Use quando perguntarem se alguém falou, comentou, mencionou, citou ou perguntou sobre um assunto, ' +
        'ou pedirem para procurar, pesquisar ou achar o que disseram de algo ' +
        '(ex.: "alguém falou de docker?", "procura o que falaram de prova", "quem comentou sobre redis?"). ' +
        'Devolve uma lista com autor, mensagem e horário de cada mensagem encontrada, da mais nova para a mais antiga; ' +
        'lista vazia quando ninguém usou o termo. ' +
        'Não serve para ver as últimas mensagens sem assunto definido (use ultimas_mensagens), ' +
        'não conta quem mais fala (use ranking_do_chat), não pesquisa na internet (use pesquisar_wikipedia) ' +
        'e é só leitura: não envia, edita nem apaga mensagens. ' +
        'Argumentos: termo (obrigatório), a palavra ou trecho procurado; limite (opcional, 1 a 50, padrão 10).',
    input: {
        termo: z
            .string()
            .trim()
            .min(1)
            .describe('Palavra ou trecho procurado no texto das mensagens, ex.: "docker" ou "prova de sexta". Maiúsculas e minúsculas tanto faz.'),
        limite: z
            .number()
            .int()
            .min(1)
            .max(50)
            .default(10)
            .describe('Quantas mensagens devolver no máximo (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => MessageSearchService.search(termo, limite)
})
