import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatMessageSearchService from '../Services/ChatMessageSearchService.js'

export default createTool({
    name: 'buscar_mensagens',
    description:
        'Procura no chat da turma as mensagens cujo texto contém uma palavra ou trecho, sem diferenciar maiúsculas de minúsculas. ' +
        'Use quando perguntarem sobre um ASSUNTO específico no chat: "alguém falou de...", "alguém comentou sobre...", ' +
        '"procura o que falaram de...", "quem citou...", "teve mensagem sobre...". ' +
        'Retorna autor, mensagem e horário, da mais nova para a mais antiga; se nada for encontrado, retorna uma lista vazia. ' +
        'NÃO lista as últimas mensagens sem um assunto (para isso use ultimas_mensagens), não filtra por autor, ' +
        'não busca sinônimos e não altera nada (só leitura). ' +
        'Informe em "termo" apenas a palavra ou o trecho procurado, não a pergunta inteira.',
    input: {
        termo: z.string().trim().min(1).max(100)
            .describe('A palavra ou o trecho procurado no texto das mensagens (ex.: "redis", "prova").'),
        limite: z.number().int().min(1).max(50).default(10)
            .describe('Quantas mensagens devolver (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => ChatMessageSearchService.search({ term: termo, limit: limite })
})
