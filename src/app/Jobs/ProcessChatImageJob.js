import { createJob } from '../../utils/job.js'
import { sleep } from '../../utils/sleep.js'
import rabbit from '../../database/connections/rabbit.js'

// Exchange de resultados: o _websocket.js assina (--results results) e entrega o chat:image para a sala
const RESULTS_EXCHANGE = 'results'

// Tempo do "processamento pesado" simulado (o TF permite simular quando o sharp não pode ser instalado)
const PROCESSING_SECONDS = 3

/**
 * Fila images (TF10). Disparado pelo Event chat:image: o websocket só repassa a imagem e este job,
 * rodando no worker nodeworker-images-container, faz o trabalho pesado fora do túnel.
 *
 * Miniatura: aqui o peso da geração é SIMULADO com uma espera de 3 s e a miniatura é a própria imagem
 * (que já chega limitada a 500 KB); quem reduz o tamanho na tela é o CSS do <img>. Para gerar de verdade,
 * instale o sharp em src/ (npm install sharp) e troque o sleep por um resize (ex.: largura 240 px).
 */
export default createJob({
    name: 'ProcessChatImageJob',
    handle: async (payload) => {
        const { name, room, filename, data, sentAt } = payload

        await sleep(PROCESSING_SECONDS)

        const thumb = data

        // O worker não conhece o io: avisa o resultado pelo exchange e cada websocket entrega na sala
        await rabbit.notify(RESULTS_EXCHANGE, 'chat:image', { name, room, filename, thumb, sentAt })

        console.log(`Imagem ${filename} de ${name} processada (sala ${room})`)
    }
})
