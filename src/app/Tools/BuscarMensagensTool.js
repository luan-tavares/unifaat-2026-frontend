import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageSearchService from '../Services/MessageSearchService.js'

// Versão vaga, usada no experimento da parte 2 do TF (trocar pela DESCRIPTION abaixo para comparar):
// const DESCRIPTION = 'Busca mensagens.'

const DESCRIPTION =
    'Procura, no histórico do chat da turma, as mensagens que CONTÊM uma palavra ou trecho de texto, ' +
    'sem diferenciar maiúsculas de minúsculas. ' +
    'Use quando perguntarem se alguém falou, comentou, citou ou mencionou um assunto, ou pedirem para ' +
    'procurar, buscar, pesquisar ou achar o que foi dito sobre algo no chat (ex.: "alguém falou de docker?", ' +
    '"procura o que disseram sobre a prova"). ' +
    'Retorna uma lista com autor, mensagem e horário, da mais nova para a mais antiga; lista vazia se nada for encontrado. ' +
    'NÃO serve para listar as últimas mensagens sem um assunto (use ultimas_mensagens), não faz ranking de quem fala mais ' +
    '(use ranking_do_chat) e não pesquisa fora do chat (use pesquisar_wikipedia). ' +
    'Argumento obrigatório "termo": a palavra ou trecho procurado; "limite" opcional (1 a 50, padrão 10).'

export default createTool({
    name: 'buscar_mensagens',
    description: DESCRIPTION,
    input: {
        termo: z.string().trim().min(1).describe('Palavra ou trecho procurado dentro do texto das mensagens (ex.: "docker"). Não diferencia maiúsculas de minúsculas.'),
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver no máximo (1 a 50). Padrão: 10.')
    },
    handle: async ({ termo, limite }) => {
        const mensagens = await MessageSearchService.search(termo, limite)

        return { termo, total: mensagens.length, mensagens }
    }
})
