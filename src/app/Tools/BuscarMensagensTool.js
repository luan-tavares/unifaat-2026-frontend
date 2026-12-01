import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import BuscarMensagensService from '../Services/BuscarMensagensService.js'

export default createTool({
    name: 'buscar_mensagens',
    description:
        'Pesquisa mensagens gravadas no chat por palavra ou trecho, sem diferenciar maiúsculas de minúsculas. ' +
        'Use quando perguntarem se alguém comentou, falou, mencionou ou discutiu um assunto específico, ' +
        'como Docker, prova ou Redis; também quando pedirem para procurar ou encontrar mensagens sobre um tema. ' +
        'Retorna autor, mensagem e horário da mais recente para a mais antiga, ou lista vazia se não encontrar. ' +
        'Não lista simplesmente as últimas mensagens, não consulta fontes externas e não cria, altera ou exclui mensagens.',
    input: {
        termo: z.string().trim().min(1).describe('Palavra ou trecho obrigatório a localizar no texto das mensagens do chat.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantidade máxima de resultados (inteiro entre 1 e 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => BuscarMensagensService.buscar(termo, limite)
})
