import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageSearchService from '../Services/MessageSearchService.js'

// Parte 2 do TF: a versão vaga, usada só no teste da tabela do tf.md (troque no "description" abaixo)
export const DESCRIPTION_VAGA = 'Busca mensagens.'

// Versão entregue: o que faz, quando usar (palavras-chave), o que retorna, o que não faz e o argumento
export const DESCRIPTION_COMPLETA =
    'Procura, no histórico do chat da turma, as mensagens que contêm uma palavra ou trecho, sem diferenciar maiúsculas de minúsculas. ' +
    'Use quando perguntarem se alguém falou, comentou, mencionou, citou ou perguntou sobre um assunto ' +
    '(ex.: "alguém falou de docker?", "o que disseram sobre a prova?", "quem comentou de redis?", "procura mensagens com deploy"). ' +
    'Retorna uma lista com autor, mensagem e horário de cada mensagem encontrada, da mais nova para a mais antiga; ' +
    'se nenhuma mensagem contém o termo, retorna lista vazia. ' +
    'Não serve para ver as últimas mensagens sem um assunto (use ultimas_mensagens), não conta quem mais fala (use ranking_do_chat) ' +
    'e é só leitura: não envia, edita nem apaga mensagens. ' +
    'Argumentos: termo (obrigatório, a palavra ou trecho procurado) e limite (opcional, 1 a 50, padrão 10).'

/**
 * A Tool só valida a entrada (zod) e delega: a consulta ao Postgres fica no MessageSearchService.
 */
export default createTool({
    name: 'buscar_mensagens',
    description: DESCRIPTION_COMPLETA,
    input: {
        termo: z.string().trim().min(1).describe('Palavra ou trecho procurado no texto das mensagens, ex.: "docker" ou "prova de sexta". Maiúsculas e minúsculas tanto faz.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver, no máximo (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => MessageSearchService.search(termo, limite)
})
