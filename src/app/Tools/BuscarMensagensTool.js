
import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import buscarMensagens from '../Services/BuscarMensagensService.js'

export default createTool({
    name: 'buscar_mensagens',

    description:
        'Busca mensagens do chat da turma por palavra ou trecho de texto, sem diferenciar letras maiúsculas de minúsculas. ' +
        'Use quando perguntarem se alguém comentou, falou, escreveu ou mencionou determinado assunto, palavra ou expressão. ' +
        'Palavras-chave: procurar mensagens, buscar comentário, alguém falou, alguém comentou, mensagens sobre, procurar no chat, o que falaram sobre determinado assunto. ' +
        'Retorna uma lista com o nome do autor, o conteúdo da mensagem e a data e horário, ordenada da mais nova para a mais antiga. Se não encontrar resultados, retorna uma lista vazia. ' +
        'Não consulta outras fontes, não pesquisa mensagens fora do chat da turma, não filtra por autor e não escreve ou altera dados no banco. ' +
        'Recebe o argumento termo, obrigatório, contendo a palavra ou trecho que deve ser procurado, e limite, inteiro de 1 a 50 que define a quantidade máxima de mensagens retornadas, com padrão 10.',

    input: {
        termo: z.string()
            .min(1)
            .describe('Palavra ou trecho de texto que será procurado nas mensagens do chat. Obrigatório.'),

        limite: z.number()
            .int()
            .min(1)
            .max(50)
            .default(10)
            .describe('Quantidade máxima de mensagens retornadas. Deve ser um inteiro entre 1 e 50. Padrão: 10.')
    },

    handle: async ({ termo, limite }) => {
        return await buscarMensagens({ termo, limite })
    }
})
