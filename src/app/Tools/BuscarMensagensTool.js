import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatSearchService from '../Services/ChatSearchService.js'

export default createTool({
    name: 'buscar_mensagens',
    description:
        'Procura mensagens do chat da turma que contenham uma palavra ou trecho, sem diferenciar maiúsculas de minúsculas. ' +
        'Use quando perguntarem se alguém falou, comentou, citou ou mencionou um assunto, ou pedirem para procurar, buscar ou achar mensagens sobre algo. ' +
        'Retorna autor, mensagem e horário, da mais nova para a mais antiga (lista vazia se nada for encontrado). ' +
        'Não lista simplesmente as mensagens mais recentes (para isso use ultimas_mensagens), não busca por significado ou sinônimos, ' +
        'não envia, altera nem apaga mensagens. ' +
        'Argumentos: termo (palavra ou trecho procurado) e limite (máximo de resultados, de 1 a 50, padrão 10).',
    input: {
        termo: z.string().trim().min(1).describe('Palavra ou trecho procurado no texto das mensagens. Ex.: "docker".'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => ChatSearchService.search(termo, limite)
})
