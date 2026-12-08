import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatSearchService from '../Services/ChatSearchService.js'

// A description é o "prompt" da Tool: a IA só enxerga o nome, este texto e o schema para decidir se a chama.
// VAGA: a versão de uma linha usada no experimento do TF12 (ver tf.md). Não é a usada em produção.
const DESCRIPTION_VAGA = 'busca mensagens'

// COMPLETA: as cinco partes (o que faz, quando usar, o que retorna, o que não faz, argumentos).
const DESCRIPTION_COMPLETA =
    'Procura no histórico do chat da turma as mensagens que contêm uma palavra ou trecho (sem diferenciar maiúsculas de minúsculas) ' +
    'e devolve as encontradas da mais nova para a mais antiga. ' +
    'Use quando perguntarem se alguém falou, comentou, mencionou ou escreveu sobre um assunto no chat, ' +
    'por exemplo "alguém falou de docker?", "procura o que disseram sobre prova", "quem comentou redis?" ou "achei que alguém mencionou o trabalho". ' +
    'Retorna uma lista de objetos com autor, mensagem e horario (ISO 8601); se nenhuma mensagem contiver o termo, devolve uma lista vazia. ' +
    'Não faz: não lista as mensagens mais recentes sem filtro (para "o que falaram por último" use ultimas_mensagens), ' +
    'não faz ranking de quem mais fala (use ranking_do_chat), não envia nem altera mensagens (só leitura) e não pesquisa na internet. ' +
    'Argumentos: termo (obrigatório) é a palavra ou trecho procurado; limite (1 a 50, padrão 10) é o máximo de mensagens devolvidas.'

// Troque aqui para repetir o experimento do TF12 (a Tool só vale com um nodemcp reiniciado)
const IS_DESCRIPTION_VAGA = false

export default createTool({
    name: 'buscar_mensagens',
    description: IS_DESCRIPTION_VAGA ? DESCRIPTION_VAGA : DESCRIPTION_COMPLETA,
    input: {
        termo: z.string().trim().min(1).describe('Palavra ou trecho a procurar nas mensagens, sem diferenciar maiúsculas de minúsculas. Exemplo: "docker".'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver no máximo (1 a 50). Padrão: 10.')
    },
    // A Tool só valida a entrada (zod, acima) e delega: a consulta fica no Service
    handle: async ({ termo, limite }) => ChatSearchService.search(termo, limite)
})
