import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatMessageSearchService from '../Services/ChatMessageSearchService.js'

export const vagaDescription = 'Busca mensagens.'

export const completaDescription =
    'Procura mensagens do chat da turma que contenham um termo ou trecho, sem diferenciar maiúsculas de minúsculas. ' +
    'Use quando perguntarem se alguém falou, comentou ou mencionou algo, ou pedirem para procurar o que foi dito sobre um assunto; ' +
    'palavras-chave incluem “falou”, “comentou”, “mencionou”, “procurar”, “buscar” e “sobre”. ' +
    'Retorna autor, mensagem e horário, da mais nova para a mais antiga; se não houver correspondências, retorna uma lista vazia. ' +
    'É somente leitura: não lista simplesmente as últimas mensagens, não filtra por autor e não altera dados. ' +
    'Informe o argumento termo com a palavra ou trecho procurado; limite é opcional e controla a quantidade de resultados (1 a 50, padrão 10).'

export default createTool({
    name: 'buscar_mensagens',
    description: completaDescription,
    input: {
        termo: z.string().min(1).describe('Palavra ou trecho obrigatório a procurar no texto das mensagens, por exemplo “docker”.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantidade máxima de mensagens a retornar (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => {
        const termoBuscado = termo.trim()

        if (termoBuscado === '') {
            return []
        }

        return ChatMessageSearchService.search(termoBuscado, limite)
    }
})
