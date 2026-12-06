import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageSearchService from '../Services/MessageSearchService.js'

const DESCRIPTION_VAGA = 'Busca mensagens.'

const DESCRIPTION_COMPLETA =
    'Procura, no histórico do chat da turma, as mensagens cujo TEXTO contém uma palavra ou trecho, ' +
    'sem diferenciar maiúsculas de minúsculas ("Docker" encontra "docker" e "DOCKER"). ' +
    'Use quando perguntarem se alguém falou, comentou, mencionou, citou, perguntou ou disse algo sobre um assunto, ' +
    'ou pedirem para procurar, pesquisar ou buscar o que a turma falou de um tema ' +
    '(ex.: "alguém falou de docker?", "quem comentou sobre redis?", "procura o que disseram da prova"). ' +
    'Retorna uma lista de mensagens com autor, mensagem e horário, da mais nova para a mais antiga; ' +
    'lista vazia quando ninguém escreveu o termo. ' +
    'Não faz: não lista as últimas mensagens sem um termo (para "o que falaram por último" use ultimas_mensagens), ' +
    'não filtra por autor, não conta quem mais fala (use ranking_do_chat), não entende sinônimos ' +
    '(busca o texto literal) e não altera nada: é só leitura. ' +
    'Argumentos: termo (obrigatório, a palavra ou trecho procurado) e limite (opcional, 1 a 50, padrão 10).'

export default createTool({
    name: 'buscar_mensagens',
    description: DESCRIPTION_COMPLETA,
    input: {
        termo: z.string().trim().min(1).max(100)
            .describe('Palavra ou trecho procurado no texto das mensagens, sem aspas. Ex.: "docker", "prova de quinta". Não diferencia maiúsculas.'),
        limite: z.number().int().min(1).max(50).default(10)
            .describe('Quantas mensagens devolver, no máximo (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => MessageSearchService.search(termo, limite)
})

export { DESCRIPTION_VAGA, DESCRIPTION_COMPLETA }
