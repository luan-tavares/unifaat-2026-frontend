Nome: Lucas José Campos da Rocha
RA: 6325123
GitHub: https://github.com/crocodiles128

## 1. Diretiva `try_files`

`try_files $uri $uri/ =404;` procura primeiro pelo arquivo correspondente ao caminho solicitado e depois tenta interpretar o caminho como diretório, procurando seu arquivo index. Sem essa ordem específica, URLs de diretórios não seriam resolvidas como páginas e o usuário receberia 404 ou teria que acessar o nome exato do arquivo.

## 2. Hierarquia Node, Element e HTMLElement

A hierarquia permite que cada tipo exponha apenas os recursos adequados. `Node` representa todo nó da árvore, incluindo textos e comentários; `Element` adiciona características de elementos; `HTMLElement` adiciona propriedades específicas de HTML. `childNodes` inclui nós de texto e comentários, enquanto `children` inclui apenas elementos. Isso importa ao contar itens em uma lista, pois espaços e quebras de linha aparecem em `childNodes`, mas não em `children`.

## 3. Coleções estáticas e vivas

Uma `NodeList` estática de `querySelectorAll()` é uma captura dos elementos existentes no momento da consulta. Uma `HTMLCollection` viva é atualizada automaticamente quando o DOM muda. Ao remover elementos enquanto percorre uma coleção viva, os índices mudam e o próximo elemento pode assumir o índice já visitado, causando elementos pulados. A coleção estática preserva a lista inicial e evita esse deslocamento.

## 4. `target` e `currentTarget`

No clique do botão dentro de um `li`, `event.target` é o botão que iniciou o clique e `event.currentTarget` é o `ul` que registrou o listener. Registrar um único listener no pai usa delegação de eventos: o clique borbulha do botão até o `ul`, permitindo lidar com itens atuais e futuros sem criar listeners para cada botão.

## 5. `preventDefault`, `stopPropagation` e fases

Capturing desce da raiz até o elemento alvo; target trata o evento no elemento alcançado; bubbling sobe do alvo até os ancestrais. `addEventListener` usa bubbling por padrão porque é útil para delegação e pelo comportamento histórico dos navegadores. `preventDefault()` cancela a ação padrão, mas não impede a propagação; `stopPropagation()` impede que o evento continue, mas não cancela a ação padrão. Em um formulário com submissão Ajax, o handler pode usar ambos: `preventDefault()` evita o recarregamento da página e `stopPropagation()` impede que um listener ancestral processe o mesmo evento.

## 6. `window` e `document`

`window` representa a janela/navegador e contém `document`, disponível como `window.document`. `localStorage` pertence ao armazenamento da janela, `fetch` pertence ao contexto global da janela e eventos como `resize` e `scroll` são associados ao `window` ou aos elementos conforme o caso. `document.querySelector(...)` funciona porque o navegador cria propriedades globais para vários membros de `window`, tornando `document` uma variável global que continua referenciando `window.document`.

## 7. Generics em TypeScript

Sem generics, seria necessário repetir funções e tipos para cada estrutura, aumentando o código, divergências e custo de manutenção em um projeto com vários desenvolvedores. Um `<T>` mantém uma única implementação parametrizada pelo tipo real usado em cada chamada e preserva o tipo de entrada e saída sem recorrer a `any`. Em `clientApi.get<Usuario[]>(...)`, o generic informa ao cliente HTTP que a resposta é uma lista tipada de `Usuario`, permitindo autocomplete e verificações em `name`, `email` e outros campos.
