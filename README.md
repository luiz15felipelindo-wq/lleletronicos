# LLE Eletrônicos — vitrine demonstrativa

Site estático, em português, publicado pelo GitHub Pages. Para testar localmente, baixe as imagens de referência e abra por um servidor HTTP (os módulos JavaScript não funcionam de forma confiável ao abrir o arquivo diretamente):

```sh
python3 scripts/download_images.py
python3 -m http.server 8000
```

Se o Unsplash não estiver acessível, a loja continua abrindo com alternativas visuais para as fotos ausentes.

## Arquivos

- `index.html`: páginas, áreas da vitrine e pontos de entrada dos recursos.
- `styles.css`: identidade visual responsiva e estilos acessíveis.
- `products.js`: catálogo de demonstração, categorias, descrições e preços de referência.
- `app.js`: busca, filtros, ordenação, favoritos, sacola, cadastro local, cotação pelo WhatsApp e assistente por palavras-chave.
- `scripts/download_images.py`: prepara fotos de referência do Unsplash para a publicação; a vitrine tem alternativas visuais se a origem estiver indisponível.
- `.github/workflows/pages.yml`: publicação automática da branch `main`.

## Antes de vender

O catálogo tem 32 itens de demonstração. Os preços são valores de referência fictícios, não validados com fornecedores. O fluxo de publicação baixa fotografias de referência do Unsplash e as inclui no site para evitar dependência da rede do visitante; são ilustrações de categoria e podem não representar o produto ou modelo efetivamente fornecido. Não são exibidas avaliações inventadas, marcas, certificações, especificações confirmadas nem níveis de estoque.

Esta versão não processa compras, pagamentos, cupons comerciais, cálculo real de frete, cadastro autenticado, histórico de pedidos ou rastreamento. Carrinho, favoritos e cadastro demonstrativo permanecem apenas no navegador atual. A opção de frete, o cupom `DEMO10` e o assistente são simulações. O checkout apenas prepara uma solicitação de cotação manual via WhatsApp; a loja deve confirmar disponibilidade, produto, preço, entrega e pagamento antes de qualquer pedido.

Para operar comercialmente, substitua as referências por produtos e fotos autorizados e verificados com fornecedores e integre um backend com autenticação, estoque, pedidos, transportadora e provedor de pagamentos. Não coloque credenciais, chaves secretas ou dados de cartão neste repositório estático.
