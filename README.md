# Radar Ofertas 360 — versão experimental

> **Seu radar de economia!** Vitrine de ofertas, descontos e cupons com links de afiliados.
> **SITE EM CONSTRUÇÃO — VERSÃO DE TESTE.** Os produtos incluídos são fictícios e identificados como "Teste".

Projeto 100% estático (HTML, CSS, JavaScript, JSON, LocalStorage e SVG), pronto para o **GitHub Pages**. Não há carrinho, checkout, pagamentos, estoque, entregas nem exibição de lojas parceiras.

## Como publicar gratuitamente no GitHub Pages

1. Crie uma conta em <https://github.com> (se ainda não tiver) e clique em **New repository**.
2. Dê um nome ao repositório (por exemplo `radar-ofertas-360`), deixe como **Public** e crie.
3. Descompacte o ZIP no seu computador. Na página do repositório, clique em **Add file > Upload files** e envie **todo o conteúdo da pasta** `RadarOfertas360` (`index.html`, `admin.html`, `404.html`, `.nojekyll`, `assets/`, `data/`…). O `index.html` precisa ficar na raiz do repositório.
   - Dica: arquivos que começam com ponto (como `.nojekyll`) podem ficar ocultos no seu computador. Eles precisam ser enviados também.
4. Clique em **Commit changes**.
5. Vá em **Settings > Pages**. Em **Build and deployment**, escolha **Deploy from a branch**, selecione a branch `main` e a pasta `/ (root)` e clique em **Save**.
6. Aguarde 1 a 3 minutos. O endereço aparecerá na mesma tela, no formato `https://SEU-USUARIO.github.io/radar-ofertas-360/`.

Todos os caminhos são relativos, então o site funciona dentro do subdiretório do repositório.

> **Não abra o `index.html` com duplo clique.** Os navegadores bloqueiam a leitura dos arquivos `data/*.json` em `file://`. Para testar no computador, use um servidor local (por exemplo, `python -m http.server` dentro da pasta e abra `http://localhost:8000`) ou publique no GitHub Pages.

## Como acessar o painel administrativo experimental

Abra `…/admin.html` (há também um link discreto no rodapé do site).

- **Senha de teste:** `radar360`
- É uma **autenticação demonstrativa, sem nenhuma segurança real**: a senha está visível no código. Não guarde dados confidenciais.

O painel tem: dashboard, produtos (cadastrar, editar, excluir, ativar/desativar, destaque, rascunho/publicado), categorias e departamentos, banners do carrossel, estatísticas experimentais de cliques e importação/exportação de JSON.

### Cadastro rápido de produto

Campos: nome, departamento, categoria, preço original (opcional), preço promocional, link de afiliado, fotografia, situação (publicado ou rascunho) e destaque. O desconto é calculado automaticamente e há uma pré-visualização do card ao vivo.

A fotografia (uma por produto) pode ser:

1. **Colada com Ctrl+V** depois de copiar uma imagem;
2. **Escolhida do computador** (ou arrastada para a área da foto);
3. **Informada por URL** de imagem.

As imagens são redimensionadas e comprimidas automaticamente (JPEG, lado maior de 900 px). Se uma URL não permitir compressão, ela é usada como está e o painel avisa.

## Como as alterações funcionam (importante)

- No painel, tudo o que você altera é salvo **somente no LocalStorage do seu navegador**. Os visitantes do site **não** veem essas alterações.
- Para publicar uma alteração para todos: abra **Dados > Exportar**, baixe `products.json`, `categories.json` e/ou `banners.json`, substitua os arquivos da pasta `data/` no repositório e faça o commit.
- **Dados > Restaurar exemplos** apaga as alterações do navegador e volta aos arquivos de `data/`.
- Imagens enviadas pelo painel ficam embutidas no JSON (base64), o que deixa o arquivo pesado. Para uma versão estável, prefira colocar as imagens em `assets/images/products/` e usar o caminho (`assets/images/products/arquivo.jpg`) no campo `image` do JSON. O armazenamento permanente de imagens virá com a integração futura (Cloudflare R2).
- Os cliques são contados no navegador de quem abre o site e servem apenas para testar a interface. Não são métricas reais.

## Personalização rápida

| O que mudar | Onde |
|---|---|
| Redes sociais e senha de teste | `assets/js/config.js` |
| Logomarca oficial | substitua `assets/images/logo-mark.svg` e `assets/icons/favicon.svg` (o nome em texto está no cabeçalho do `index.html`) |
| Cores e fontes | variáveis no início de `assets/css/style.css` (`--navy`, `--yellow`, `--red`…) |
| Textos de privacidade, termos e avisos | objeto `PAGES` em `assets/js/app.js` (são textos-modelo: revise com apoio jurídico) |
| Produtos, categorias, banners | `data/*.json` ou pelo painel + exportação |

Destino dos botões dos banners: `secao:superofertas`, `secao:cupons`, `secao:dia`, `secao:vendidos`, `secao:achadinhos`, `dept:id-do-departamento` (ex.: `dept:casa`) ou um link `https://…`.

## Estrutura

```text
RadarOfertas360/
├── index.html · admin.html · 404.html · .nojekyll · README.md
├── assets/
│   ├── css/    style.css · responsive.css · admin.css
│   ├── js/     config.js · icons.js · utils.js · storage.js · products.js
│   │           search.js · carousel.js · app.js · admin.js
│   ├── images/ logo, banners e imagens demonstrativas
│   └── icons/  favicon.svg
└── data/       products.json · categories.json · banners.json
```

## Preparado para o futuro

Toda a leitura e gravação de dados passa por `assets/js/storage.js` (`RO.store`). Na versão definitiva, basta trocar essas funções por chamadas a uma API (Cloudflare Workers + banco de dados), com autenticação segura, imagens no R2 e métricas reais de acesso e conversão. Nada disso foi implementado agora.

## Observações

- SEO básico incluído (título, descrição, Open Graph). O painel e a página 404 usam `noindex`.
- A página `404.html` descobre o endereço-base do GitHub Pages pelo caminho da URL; em domínio próprio ela volta para `/`.
- Fontes (Bricolage Grotesque e Figtree) vêm do Google Fonts, com alternativas do sistema caso não carreguem.
- Acessibilidade: navegação por teclado, foco visível, link "ir para as ofertas", rótulos para leitores de tela e respeito à preferência de movimento reduzido.
