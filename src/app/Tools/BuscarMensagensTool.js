import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatSearchService from '../Services/ChatSearchService.js'

/**
 * TF12, parte 2 ("a description decide"): as duas versões ficam aqui para a troca ser uma linha só.
 * Para o teste com a vaga, troque DESCRIPTION_COMPLETA por DESCRIPTION_VAGA no createTool abaixo
 * e reinicie o nodemcp (docker compose restart nodemcp-container). A entregue é a completa.
 */
const DESCRIPTION_VAGA = 'Busca mensagens.'

const DESCRIPTION_COMPLETA =
    // 1. O que faz
    'Procura, nas mensagens gravadas no chat da turma, as que contêm uma palavra ou trecho, ' +
    'sem diferenciar maiúsculas de minúsculas. ' +
    // 2. Quando usar, com as palavras-chave que uma pessoa usaria
    'Use quando perguntarem se alguém falou, comentou, mencionou, citou ou perguntou sobre um assunto no chat, ' +
    'ou pedirem para procurar, buscar, achar ou pesquisar o que disseram sobre algo ' +
    '(ex.: "alguém falou de docker?", "procura o que comentaram sobre a prova", "quem mencionou redis?"). ' +
    // 3. O que retorna
    'Retorna uma lista com autor, mensagem e horário, da mais nova para a mais antiga; ' +
    'se ninguém falou do termo, retorna uma lista vazia. ' +
    // 4. O que NÃO faz
    'NÃO lista as últimas mensagens sem um termo (para isso use ultimas_mensagens), não conta quem mais fala ' +
    '(use ranking_do_chat), não pesquisa fora do chat (use pesquisar_wikipedia) e não envia nem altera mensagens: só leitura. ' +
    // 5. Os argumentos
    'Argumentos: termo (obrigatório, a palavra ou trecho procurado) e limite (opcional, de 1 a 50, padrão 10).'

export default createTool({
    name: 'buscar_mensagens',
    description: DESCRIPTION_COMPLETA,
    input: {
        termo: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .describe('A palavra ou trecho procurado nas mensagens do chat, em poucas palavras (ex.: "docker", "prova", "redis"). Obrigatório.'),
        limite: z
            .number()
            .int()
            .min(1)
            .max(50)
            .default(10)
            .describe('Quantas mensagens devolver, no máximo (inteiro de 1 a 50). Padrão: 10.')
    },
    // A Tool só valida (zod, acima) e delega: a consulta é do Service
    handle: async ({ termo, limite }) => ChatSearchService.search(termo, limite)
})
