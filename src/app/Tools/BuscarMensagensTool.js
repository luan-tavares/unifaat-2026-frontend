import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageSearchService from '../Services/MessageSearchService.js'

const DESCRIPTION_COMPLETA =
    // 1. O que faz
    'Procura, no histórico do chat da turma, as mensagens que CONTÊM uma palavra ou trecho de texto, ' +
    'sem diferenciar maiúsculas de minúsculas. ' +
    // 2. Quando usar (palavras-chave)
    'Use quando perguntarem se alguém falou, comentou, mencionou, citou, perguntou ou disse algo SOBRE um assunto ' +
    '(ex.: "alguém falou de docker?", "o que comentaram sobre a prova?", "quem mencionou redis?", "procura mensagens com deploy"). ' +
    // 3. O que retorna
    'Retorna uma lista de { autor, mensagem, horario }, da mais nova para a mais antiga; lista vazia quando ninguém usou o termo. ' +
    // 4. O que NÃO faz
    'NÃO serve para ver as últimas mensagens sem um assunto (use ultimas_mensagens), NÃO conta quem mais fala (use ranking_do_chat), ' +
    'NÃO busca na internet (use pesquisar_wikipedia) e NÃO envia nem apaga mensagens. ' +
    // 5. Argumentos
    'Argumentos: termo (obrigatório), a palavra-chave do assunto, curta, sem a pergunta inteira (ex.: "docker"); ' +
    'limite (opcional, 1 a 50, padrão 10), quantas mensagens devolver.'

// Versão vaga, usada no experimento da parte 2 do TF (troque a description abaixo para comparar)
const DESCRIPTION_VAGA = 'Busca mensagens.'

export default createTool({
    name: 'buscar_mensagens',
    description: DESCRIPTION_COMPLETA,
    input: {
        termo: z.string().trim().min(1).max(100).describe('Palavra ou trecho procurado no texto das mensagens (ex.: "docker"). Sem diferenciar maiúsculas.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => MessageSearchService.buscar(termo, limite)
})
