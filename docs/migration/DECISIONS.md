# Decisões e premissas

Registro das escolhas feitas sem consulta, conforme a carta de execução: onde a
informação não existia, o padrão mais seguro foi adotado e anotado aqui. Cada entrada diz
**o que** foi decidido, **por quê**, e **como reverter** se a premissa for negada.

> **2026-09-10 — o kit de front-end substituiu o design anterior.** A §7, no fim deste
> arquivo, registra a rodada que reconstruiu o front sobre `maquina-nerd-kit/`. Ela
> supera: §1.3 (agora é Tailwind), §2.1–§2.7 (paleta, Figtree e tema escuro saíram), §3.2 e
> §3.5 na parte de especiais/ao vivo/lista (esses templates não existem no kit), §4.2
> (`/reviews` virou `/tag/reviews`) e a precedência de editorias da §4.8. O resto continua
> valendo.

---

## 1. Ambiente e ferramentas

### 1.1 `APP_ENV` separado de `NODE_ENV`

`next build` sempre define `NODE_ENV=production`. Se as travas de produção — sobretudo a
que proíbe o provider de fixtures — dependessem de `NODE_ENV`, seria **impossível** gerar
o build em modo fixture de que a auditoria visual e o CI dependem.

`APP_ENV` nomeia o _deployment_ e cai para `NODE_ENV` quando ausente, então um deploy real
que nunca o define continua com todas as travas. Servir leitores a partir de fixtures
exige um rebaixamento explícito e visível.

**Reverter:** remover `APP_ENV` e aceitar que o gate visual só rode em desenvolvimento.

### 1.2 BOM UTF-8 nos scripts PowerShell da orquestração

`Inspect-Inputs.ps1` falhava com `MÃ¡quina Nerd template completo.zip`: o Windows
PowerShell 5.1 (o shell desta máquina) lê `.ps1` sem BOM como ANSI. Os três scripts
receberam um BOM UTF-8; **o conteúdo não mudou**.

### 1.3 CSS escrito à mão em vez de Tailwind

`docs/02` sugere Tailwind lendo os tokens. Optou-se por uma folha de estilo única sobre a
camada de tokens: o orçamento de CSS é 25 KB, os protótipos codificam um conjunto pequeno
e fechado de composições, e — o que mais pesou — a regra "nenhum hex de marca em UI
compartilhada" fica **mecanicamente verificável**: há exatamente um arquivo para auditar.

**Reverter:** adotar Tailwind lendo `packages/tokens`; nenhum componente muda de API.

---

## 2. Design

### 2.1 `--mn-fg2` escurecido de `#7C818A` para `#6B7078`

`docs/09` afirma que `#7C818A` passa AA para 16px+. **Não passa.** É 3,91:1 sobre branco e
3,66:1 sobre `--mn-surf`; texto de tamanho normal exige 4,5:1. O axe-core reprovava
**todas** as páginas. O novo tom dá 4,99:1 e 4,65:1 — a menor mudança que torna a paleta
aprovada efetivamente acessível.

Foi acrescentado `--mn-fg2-strong: #5F646C` para o caso de `--mn-surf2` (#ECECEF), onde
mesmo o tom novo fica em 4,23:1.

### 2.2 Avatar âmbar escurecido de `#C77800` para `#8A5B00`

A paleta de avatar reaproveita os acentos de editoria, mas um avatar carrega iniciais
brancas em 11px bold: `#C77800` com branco é 3,43:1. O acento de editoria em si **não
mudou** — ele só é usado como cor de rótulo sobre fundo claro, nunca atrás de texto branco.

### 2.6 As fixtures usam as fotografias dos protótipos

Os gradientes gerados por `pnpm fixtures:media` são um bom placeholder e uma apresentação
errada: uma home cujas capas são todas retângulos de duas cores lê como wireframe.

`pnpm fixtures:media:reference` baixa as quinze fotografias que os sete `*.dc.html`
referenciam — todas em `www.maquinanerd.com.br/wp-content/uploads/`, o WordPress do
próprio operador —, redimensiona para 1600px e grava em `public/fixtures/`. O host é
fixado no script; qualquer outro é recusado.

**Reverter:** `pnpm fixtures:media` regenera os gradientes e as baselines voltam com
`pnpm test:visual --update-snapshots`. Se o operador preferir não versionar fotografia de
divulgação neste repositório, é essa a saída — um comando.

### 2.7 `--brand-solid`, para o vermelho preenchido

`--brand-ink` é o vermelho **como tipo**, e `--brand-text` vira vermelho claro no tema
escuro para continuar legível como tipo. Uma pílula preenchida precisa do oposto: uma
superfície escura o bastante para o branco sentar em cima, nos dois temas.

Usar `--brand-text` como fundo produziu uma barra clara com tipo vermelho sobre vermelho —
invisível, e só no tema escuro. `--brand-solid` (com `--brand-solid-ink`) nomeia o caso,
e é 6,6:1 com branco.

### 2.3 Escopo de tokens para superfícies escuras

Faixas que se pintam de escuro enquanto o tema da página é claro (rodapé, faixa de vídeo,
newsletter, "Onde assistir", capas) **repontam os tokens neutros** em vez de reestilizar
cada componente aninhado. Corrigir `.mn-videoband .mn-card__title` um a um foi exatamente
como o rodapé acabou com texto em 1,04:1.

### 2.4 Rótulos do cabeçalho colapsam abaixo de 600px

Busca, tema e menu são três pílulas rotuladas; em 390px estouram o shell. Os rótulos viram
ícones e o nome acessível migra para `aria-label` — some o texto visível, não o nome.

### 2.5 `<h1>` invisível na home

O protótipo usa o logo como cabeça de página, o que é imagem e não título. A home recebeu
um `<h1>` visualmente oculto: o outline do documento e a busca exigem um, e o design
aprovado não muda.

---

## 3. Integração com o Kal El

### 3.1 Uma mudança mínima no CMS: filtro `?slug=`

Detalhada em [KAL-EL-DISCOVERY.md](./KAL-EL-DISCOVERY.md). Commit separado, branch própria
no repositório do Kal El (`feat/article-slug-filter`, `83ad1e8`), com teste próprio.

O adaptador **continua correto sem ela**: o resultado filtrado é sempre reconferido contra
o slug pedido, e uma divergência cai no índice completo.

### 3.2 O que não foi mudado no Kal El, e por quê

Comercial (oferta/preço/nota), especiais/dossiês e eventos ao vivo **não têm modelo** no
CMS. Poderiam ter sido acrescentados; não foram, porque cada um exige migração de banco e
decisão de produto — o oposto de "mudança mínima indispensável". O domínio do portal
suporta todos eles; o mapper preenche o que o CMS sabe expressar hoje e as propostas estão
registradas. **Consequência honesta:** BuyBox e nota de review não renderizam para conteúdo
autorado no Kal El até que a mudança seja aceita.

### 3.5 No template de lista, toda `h2` é uma entrada

Os numerais e o índice "Nesta lista" derivam das `h2` do documento, porque o modelo do Kal
El tem heading e nada mais estreito. Uma subseção editorial dentro de uma lista numerada
seria numerada junto.

Os dois lados leem o mesmo conjunto, então nunca discordam entre si — o que não conseguem
é discordar de uma intenção que o documento não sabe expressar. É a mesma classe de
convenção das tags reservadas: mudá-la é acrescentar um tipo de nó ao CMS, não ajustar
CSS.

### 3.3 Convenções por tag reservada

`longform` e `ao-vivo` selecionam template; `patrocinado`, `afiliado`, `review-amostra` e
`campanha` marcam conteúdo comercial; `morte`, `acidente`, `tragedia`, `processo-judicial`
e `violencia` suprimem publicidade no servidor. São convenções editoriais, não campos —
mudá-las é mudar `RESERVED_TAGS` em um arquivo.

### 3.4 Proteção de replay sem timestamp assinado

O Kal El não envia timestamp. A defesa é a assinatura HMAC do corpo mais o nonce de
idempotência com _claim atômico_. Houve também uma janela derivada do `publishedAt`
assinado; saiu na revisão do PR (§7.13), porque recusava as retentativas legítimas do
worker. O store é em processo; em múltiplas instâncias o pior caso é uma revalidação
redundante, nunca um efeito duplicado.

### 3.5 Preview: sessão presa a um artigo

`draftMode()` é um interruptor global. Sozinho, um token legítimo de um rascunho abriria
qualquer slug não publicado que alguém adivinhasse. Um grant assinado em cookie `HttpOnly`
nomeia o slug autorizado, e toda superfície de preview o confere.

---

## 4. Rotas e SEO

### 4.1 Sem `loading.tsx` na raiz

Um `loading.tsx` de rota abre um limite de Suspense **acima** do componente de página, e o
Next descarrega o shell — comprometendo o HTTP 200 — antes que `notFound()` ou `redirect()`
possam rodar. **Toda página inexistente virava um soft-404 com status 200**, e
`/{categoria}/page/1` renderizava em vez de redirecionar. Os estados de carregamento foram
movidos para dentro das páginas, abaixo do ponto onde o status é decidido.

### 4.2 `reviews` é editoria, não segmento reservado

Havia uma rota `/reviews/[slug]` que redirecionava para a URL canônica do artigo — que,
para um review, é `/reviews/{slug}`: um **loop**. `reviews` saiu de `RESERVED_SEGMENTS` e a
rota dedicada foi removida; `[categoria]/[slug]` a serve como qualquer outra editoria, e o
índice estático `/reviews` continua sombreando a listagem.

### 4.3 Sitemap paginado com nomes estáveis

O índice precisa nomear **todos** os arquivos filhos. Um cursor opaco não é enumerável, e
o header `Link: rel="next"` não é seguido por crawler de sitemap — só as primeiras 100 URLs
eram descobríveis. Agora o índice declara `articles-1.xml … articles-N.xml`, e `N` vem do
índice completo cacheado.

### 4.4 Artigo sem editoria não tem URL pública

O Kal El permite publicar sem categoria; este site não tem rota para isso — `/{slug}` seria
lido pelo catch-all como editoria. O repositório filtra esses artigos de toda listagem e
`articleHref` devolve `null` em vez de inventar um endereço.

### 4.6 Duas origens: a REST e o arquivo SQL

Durante toda a fase anterior existia só a REST, e a decisão registrada aqui era que um
leitor de arquivo escrito antes de o arquivo existir seria adivinhação — prefixo de
tabela, plugins e charset são fatos de um export específico.

**O arquivo chegou** (`127_0_0_1.sql`, 1,66 GB, phpMyAdmin, 2026-08-21), então a condição
que a decisão nomeava deixou de valer e `scripts/wp/archive.ts` foi escrito contra o dump
real: prefixo `wp_`, `utf8mb4`, permalinks `/%postname%/`, 41.318 posts publicados e
73.173 anexos. Ele implementa `WpReadSource` — a mesma superfície da REST, agora um tipo
que o compilador verifica — e nenhum consumidor sabe qual dos dois recebeu.

Três coisas que a REST fazia de graça e o leitor de arquivo precisou fazer:

| O que                | Por quê                                                                                                                                                                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wpautop`            | A API devolve conteúdo renderizado; o banco tem conteúdo cru. **45% do arquivo (18.786 posts) é do editor clássico e não tem um único `<p>`.** Sem isso, esses artigos importariam com as figuras e nenhuma palavra do texto — e o relatório diria sucesso. |
| Permalink calculado  | `post.link` sai de `permalink_structure`. A tabela de redirects depende dele.                                                                                                                                                                               |
| URL de mídia montada | De `home` + `_wp_attached_file`, **nunca de `guid`**: os guids deste arquivo ainda apontam para `http://13.48.147.139`, uma máquina que não serve o site há anos.                                                                                           |

O leitor **não faz nenhuma requisição de rede**. Os bytes dos anexos vêm de um diretório
de uploads extraído (`--uploads`), então uma importação de arquivo não pode ser apontada
para lugar nenhum e `--allow-private-assets` é recusado com ela.

A alternativa — restaurar o dump num WordPress local e usar a REST — continua válida e
documentada no [RUNBOOK §4.0](./RUNBOOK.md), mas não é viável aqui: as mídias estão dentro
de um `tar.gz` de 101 GB em 19 partes, e nem WSL nem Docker estão disponíveis nesta
máquina.

### 4.8 Uma categoria do WordPress é uma editoria ou é uma tag

O arquivo tem **8.619 categorias e 36.438 tags**; o portal tem seis editorias. Importar
categoria por categoria criaria 8.613 segmentos de rota — `/noticias`, `/netflix`,
`/robert-de-niro` — que nenhum template, nenhuma navegação e nenhum protótipo tem. A
arquitetura aprovada diz o contrário: _sub-editorias são tags, nunca segmentos de rota_.

Então: slug entre as seis → editoria; qualquer outro → **tag**. Nada é descartado —
`noticias`, em 32.781 posts, vira tag e continua em todos eles.

Medido no arquivo real: 41.020 dos 41.318 posts publicados (99,3%) têm exatamente uma
editoria, 190 têm duas e 298 não têm nenhuma.

- **Duas editorias** (190 posts, 0,46%): vence a precedência `reviews, animes,
quadrinhos, games, series, filmes` — mais específica primeiro, com `reviews` na frente
  porque é um _formato_ com template e índice próprios. As demais editorias do post são
  descartadas em vez de viram tags: uma tag "Filmes" ao lado da editoria `series` se lê
  como seção e não é uma.
- **Nenhuma editoria** (298 posts): **falha, não aviso.** O portal remove um artigo sem
  editoria de toda listagem e do sitemap, então importá-lo produz algo que existe e não
  pode ser encontrado. A execução escreve `unmapped-categories.json` com as categorias
  responsáveis e quantos posts cada uma resgataria; preenchido, vira `--category-map`.

`post.categories[0]` **não** serve para escolher: o WordPress ordena por term id, e neste
arquivo a primeira categoria é uma editoria em 8.459 posts e `noticias` na maioria dos
outros 32.858. O `build-redirects.ts` usava exatamente isso, e mandaria quatro de cada
cinco redirects para uma seção inexistente.

### 4.9 Colchetes no meio do texto não são shortcodes

O conversor apagava tudo que casasse com `[palavra ...]`. O WordPress não faz isso: ele
expande shortcodes _registrados_ e imprime o resto literalmente — e este site praticamente
não registra nenhum (o Powerkit, dono dos 40 `[powerkit_toc]`, nem está em
`active_plugins`).

O que estava sendo apagado era prosa:

> "Eu trocava ideias com **[a presidente da Lucasfilm]** Kathleen Kennedy"
> "eu era sincero ao pensar que era o fim **[risos]**"
> "…Sit Down With **[SPOILER]**"

Interpolação jornalística, marcador de transcrição e parte de um título. Agora só sai o
que é sintaxe de shortcode sem ambiguidade: fechamento `[/nome]`, nome com `_` ou `-`, ou
atributos `chave="valor"`. O resto fica e é contado como `bracket-text:*` — inclusive os
~1.400 marcadores de template que o pipeline de geração deixou por preencher
(`[Nome do Ator]`, `[INSERIR VÍDEO AQUI]`), que são exatamente o que o leitor vê hoje no
site publicado.

### 4.10 Imagem de terceiro não vira imagem nossa

Das 87.771 `<img>` no corpo dos artigos, **28.140 são da biblioteca de mídia do site** e
**44.304 são hotlink de outros veículos** — `static0.srcdn.com` (ScreenRant, 28.050),
`static0.thegamerimages.com`, `variety.com`, `www.hollywoodreporter.com`,
`comicbook.com`, entre 61 domínios. Outras **14.445** têm a URL corrompida na origem, com
espaços e quebras de linha dentro do host e do caminho
(`https://lumiere-a. akamaihd.\n\nnet/v1/images/image_49e88d01. jpeg. region=…`).

O importador **não baixa nenhuma delas**. Duas razões, e a segunda é a que decide:
tecnicamente uma imagem sem `mediaId` não vira nó de documento no Kal El; juridicamente,
baixá-las converteria _hotlink_ em _hospedagem_, que é uma exposição materialmente maior.
Essa é uma decisão do operador, não de engenharia — o relatório agora quebra o número por
domínio (`image:external:<host>`) em vez de somar tudo num `image:unresolved` opaco, que
misturava uma questão de licenciamento com um bug de mapeamento. O bug de mapeamento de
verdade são **466** imagens do próprio domínio que não casaram.

As URLs corrompidas não são recuperáveis: reverter "espaço depois do ponto" é ambíguo
porque o `?` da query também virou `. `. Adivinhar produziria URLs inventadas.

**As capas não são afetadas** — vêm de `_thumbnail_id`, que aponta para a biblioteca de
mídia. 40.663 dos 41.318 posts têm uma.

### 4.7 Reimportação não sobrescreve edição editorial

`If-Match` sozinho protege os milissegundos entre ler a versão e escrever — não diz nada
sobre um editor que melhorou o texto na semana passada. O runbook prometia que um artigo
editado depois da importação seria deixado intacto; o código não fazia isso.

O state file agora guarda a versão que a importação escreveu (`articleVersions`). Se o
Kal El estiver em outra versão, a mudança não é nossa para sobrescrever: o artigo é
pulado, a execução termina com código 1 e o relatório nomeia o artigo.

**Consequência aceita:** uma primeira execução defeituosa em um artigo que alguém depois
editou não pode ser reparada rodando de novo. A ferramenta reporta e uma pessoa decide —
que é melhor que apagar trabalho de redação em silêncio.

### 4.5 O permalink legado, confirmado — e por que a tabela não serve

`permalink_structure` é **`/%postname%/`**, e o plugin `no-category-base-wpml` estava
ativo. Ou seja: os 41.318 artigos **e** os 8.619 arquivos de categoria estão indexados em
`/{slug}`, num único espaço de nomes na raiz. Todos caem em `/[categoria]`.

Escrever isso como tabela não funciona. Uma entrada por artigo são ~5 MB de JSON dentro
do bundle do `middleware.ts`, que roda no edge a cada requisição — acima do limite de
tamanho, e reparseado a cada cold start, para codificar uma regra sem exceções: _o slug é
o mesmo, só a editoria é nova_. A versão anterior emitia cinco formas por post e chegava a
206.590 entradas.

Então a regra virou resolução, em `lib/legacy-permalink.ts`: `/[categoria]` procura o
segmento desconhecido no CMS — artigo primeiro, tag depois — e responde 308 para o
endereço real. `cache()` do React garante uma consulta só, porque `generateMetadata` e a
página correm juntas.

**308, não 301** — o Next não tem 301: `permanentRedirect()` é 308. Para um buscador os
dois são equivalentes; a diferença é que 308 preserva o método da requisição, o que é
inerte em um caminho que só responde GET. O status está fixado em teste, porque a
documentação afirma qual é.

A tabela continua existindo para o que é exceção de verdade: redirects que um editor
cadastrou no Kal El, o CSV do operador, e os posts cujo slug muda ao passar por
`slugify`. Sobre o arquivo real isso dá **17 entradas** — 41.003 posts cobertos pela
regra, 12 com slug acima de 120 caracteres e 5 com um caractere gujarati
percent-encoded que alguma ferramenta de edição deixou cair no meio do slug.

**Ainda não é possível declarar "zero 404"** sem a amostra de URLs de tráfego do Search
Console — continua como pendência externa.

---

## 5. Segurança

### 5.1 CSP: estrita onde dá, e honesta onde não dá

Tentou-se primeiro `script-src 'self' 'sha256-…'` com o hash do único script inline do
projeto, sem `'unsafe-inline'`. **Não funciona:** o Next emite vários scripts inline de
bootstrap por página (o payload de flight), com hash diferente a cada página. Medido no
browser:

```
Refused to execute inline script … Either the 'unsafe-inline' keyword, a hash
('sha256-OBTN3RiyCV4…'), or a nonce is required
```

A alternativa — nonce por request — força toda rota a renderizar dinamicamente e destrói o
ISR em que toda a estratégia de entrega se apoia.

A política final enforça tudo o que pode enforçar: `default-src 'self'`, `object-src 'none'`,
`base-uri`, `form-action`, `frame-ancestors`, `frame-src` com allowlist de dois players,
`connect-src 'self'` e `img-src` restrito à allowlist. `script-src` aceita `'unsafe-inline'`,
o que **ainda bloqueia script de outra origem** — o vetor realista para um portal que roda
código de anúncio e de embed. Não bloqueia script inline injetado; esse vetor está fechado
estruturalmente, porque nenhum HTML não confiável é inserido em lugar nenhum.

`style-src` aceita inline porque o React escreve os atributos `style` usados para
aspect-ratio e reserva de anúncio, e não há equivalente por hash para estilo em atributo.

### 5.2 `TRUST_PROXY` obrigatório em produção

O rate limit agrupa por endereço do cliente. Sem configuração explícita, as duas respostas
são ruins: confiar em `x-forwarded-for` deixa qualquer chamador forjar um balde privado por
request; ignorá-lo junta todos os visitantes em um balde só. Nenhuma das duas deve ser
alcançada por omissão, então a validação de ambiente exige a escolha. Qual entrada do
cabeçalho vale, e o Cloudflare na frente, em §7.14.

### 5.3 Proxy de mídia sem SSRF

A única entrada é um UUID; a URL de destino é construída a partir da base configurada e do
`siteId`. O tipo da resposta é fixado pelo MIME registrado no CMS e apenas formatos raster
são reemitidos — SVG seria conteúdo ativo na origem confiável.

---

## 6. Pendências que dependem do operador

| Pendência                               | Bloqueia                                   |
| --------------------------------------- | ------------------------------------------ |
| Padrão real de permalink do WordPress   | validação "zero 404" dos redirects         |
| Amostra das 1.000 URLs de maior tráfego | mesmo item                                 |
| Credenciais reais do Kal El             | execução contra CMS real                   |
| Endpoint interno do Cinerie             | módulo "Onde assistir" com dado real       |
| Provedor de newsletter                  | `/api/newsletter` responde 501 até existir |
| Network code do GAM                     | carregamento real de anúncios              |
| CMP de consentimento LGPD               | substituir o banner próprio, se exigido    |

> A linha do Cinerie saiu da lista em 2026-09-10: o módulo "Onde assistir" não existe no
> kit de front-end (§7.4).

---

## 7. Rodada do kit de front-end (2026-09-10)

O `Máquina Nerd template completo.zip` foi **substituído pelo operador** em 2026-09-10
18:51 (SHA-256 `d07c3014…87e157`, 209.191 bytes; o anterior era `1AF2D34A…99EEF8C`, 47,7
MB). O conteúdo novo é `maquina-nerd-kit/`: sete protótipos, seis documentos de
especificação e um prompt de implementação. Ele é a fonte visual canônica desta rodada. O
ZIP não foi alterado; cópia de trabalho em `.migration-reference/maquina-nerd-kit/`
(ignorada).

### 7.1 Onde o kit e o CLAUDE.md divergem

| Tema                 | Kit                           | CLAUDE.md                               | Adotado                                                                                                                                                                  |
| -------------------- | ----------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CMS do adaptador     | "WordPress REST"              | Kal El no runtime; WP só importação     | **Kal El.** O adaptador do kit (`lib/content/`) consome o repositório Kal El já testado.                                                                                 |
| Paradas para revisão | "pare ao fim de cada etapa"   | não parar para escolhas reversíveis     | Execução contínua, como o usuário pediu ("execute e construa tudo").                                                                                                     |
| Parágrafo            | `{ tipo: 'paragrafo', html }` | `ContentBlock[]` tipado, sem HTML bruto | **Trechos tipados** (`Trecho[]`). Nenhum `dangerouslySetInnerHTML` em artigo.                                                                                            |
| Tema escuro          | não existe nos protótipos     | "temas claro/escuro" por template       | **Só claro.** Um escuro seria um visual inventado; o kit proíbe improvisar. Tokens em CSS custom properties: um tema escuro desenhado entra sem mexer em componente.     |
| Fixtures             | `lib/content/fixtures/`       | —                                       | O corpus fica em `packages/content/src/fixture/` (domínio), para passar pelo mesmo mapeamento do Kal El; `lib/content/fixtures/` guarda o que só existe na apresentação. |

**Reverter o tema:** acrescentar um bloco `[data-theme='dark']` em `tokens.css` redefinindo
as variáveis `--color-*` — nenhum componente usa hex.

### 7.2 Tailwind v4, `@theme static`, `--spacing: 1px`

O kit pede Tailwind com os tokens. `packages/tokens/src/tokens.css` é o `@theme`; paleta,
raios e sombras padrão foram **zerados**, então não existe `shadow-*` nem `rounded-lg` para
alguém usar por engano. `--spacing: 1px` faz as medidas do protótipo virarem classes
literais (`px-68`, `gap-40`).

`static` porque as cores de editoria chegam por dado (`var(--color-ed-cinema)` inline) e o
Tailwind só emite variáveis que alguma classe usa: sem `static`, **todo filete, preenchimento
e rótulo de editoria sumiu** no primeiro build — visto no navegador, corrigido, e agora
coberto pelo teste de contraste, que lê os valores do próprio CSS.

### 7.3 Contraste: onde a tabela do próprio kit reprova a regra do kit

O kit exige todo texto ≥ 4,5:1 e, na mesma tabela, pinta texto branco sobre cores que não
passam. Medido (`tests/unit/tokens-contrast.test.ts`):

| Editoria              | Cheia     | Branco | Tinta #111 | Adotado quando há texto sobre a cor              |
| --------------------- | --------- | -----: | ---------: | ------------------------------------------------ |
| Cinema                | `#A248FC` |   4,31 |       4,38 | **nenhum passa** → fundo `#7A21DB` (branco 6,84) |
| Séries e TV           | `#5075FC` |   3,97 |       4,76 | tinta                                            |
| Quadrinhos            | `#EA8D49` |   2,50 |       7,56 | tinta                                            |
| Games, Animes, Vídeos | —         |  < 2,3 |        > 8 | tinta (como o kit já dizia)                      |

Os filetes de 4px, a regra da citação e todo preenchimento sem texto mantêm a cor cheia. O
título da editoria (34px) usa a variante de texto, como a regra 01 do kit manda ("rótulo
em texto usa sempre a variante de texto"): a cheia fica abaixo de 3:1 em Games, Animes,
Vídeos e Quadrinhos.

Dois ajustes que o axe exigiu:

- **Links no corpo sublinhados.** Só pela cor, o link fica a 1,4–1,8:1 do texto ao redor
  (WCAG 1.4.1 pede 3:1 ou outra marca). O sublinhado é o mesmo, discreto, que o protótipo
  usa em "Toda a Marvel".
- **Preço no botão da loja sem `opacity`.** Branco a 85% sobre `#E30613` dava 3,75:1.

"Mais" na nav é neutro: o hover preenche de cinza e o rótulo fica em tinta (branco sobre
`#B8B8B8` seria 1,98:1).

### 7.4 O que o kit não tem e saiu do site

Especiais/dossiês, ao vivo, reviews com nota, comparativo, landing de campanha, enquete,
"Onde assistir" (Cinerie), barra de rede, tema escuro e breadcrumb visível. As rotas
`/especiais/*`, `/ao-vivo/*`, `/reviews`, `/publicidade` e `/api/live` foram removidas;
`/especiais` agora é uma editoria comum. O JSON-LD `BreadcrumbList` continua em toda página.

### 7.5 Slugs de editoria do kit, e os antigos

`cinema, series-e-tv, games, quadrinhos, animes, videos, especiais` (kit docs/03). O
arquivo WordPress arquiva sob `filmes, series, quadrinhos, games, animes, reviews`:

- **Importador:** `filmes → cinema`, `series → series-e-tv`, `reviews → especiais` (e também
  a tag `reviews`, para o arquivo sobreviver em `/tag/reviews`). A editoria criada leva o
  nome do kit ("Cinema"), não o do WordPress ("Filmes"). Precedência:
  `especiais, animes, quadrinhos, games, videos, series-e-tv, cinema`.
- **URLs:** `/filmes → /cinema`, `/series → /series-e-tv`, `/noticias → /`,
  `/reviews → /tag/reviews`, `/publicidade → /anuncie`, com página e slug preservados, num
  salto só (tabela + regra no edge; teste garante que a regra do edge e `RENAMED_DESKS`
  concordam).

### 7.6 O layout da matéria é uma tag reservada

O kit escolhe a composição por matéria (`layout: padrao | overlay | oferta`). O Kal El não
tem esse campo. Convenção: tag `capa-em-tela-cheia` → overlay; tag `oferta` (ou `ofertas`,
ou `afiliado`) → oferta, que vive em `/ofertas/{slug}` qualquer que seja a editoria. O
endereço de oferta é decidido em **uma** função (`articlePath`), usada por link, canonical,
sitemap e redirect. Tags reservadas não aparecem como filtro nem têm arquivo público.
**Proposta ao Kal El:** um campo `presentation.layout` (KAL-EL-DISCOVERY).

### 7.7 A coluna de texto alinhada ao menu, sem medir em runtime

O protótipo mede o menu com `getBoundingClientRect` e reposiciona a coluna depois do
carregamento — o que é layout shift. Aqui é uma grade fixa com os números medidos no build
(`--mn-nav-w: 798.27px` a 13px, `670.41px` a 12px) e margens derivadas das caixas fixas do
cabeçalho. `tests/e2e/layout.spec.ts` remede a nav e reprova se coluna e menu divergirem
mais de 2px.

**Os dois lados são fixos.** A primeira versão fixava só a coluna e deixava o menu com a
largura do texto. A CI em Linux mostrou o problema: lá os rótulos saem mais estreitos e o
menu, centralizado, andou **19,4px** em relação à coluna — o leitor em Linux, Mac ou
Android veria o desalinhamento. Agora os nove itens preenchem uma caixa com exatamente essa
largura (`SiteHeader`), cada um crescendo um pouco (`flex-auto`, rótulo centralizado). No
Windows, onde os números foram medidos, a sobra é zero e nada muda; nos outros sistemas a
diferença se distribui entre os itens, e as bordas continuam onde a coluna espera.

### 7.8 Datas: "Atualizado em" só para edição de verdade

Um artigo importado é gravado no Kal El no dia da migração; `updatedAt` seria essa data em
41 mil artigos. `editedAt` = `updatedAt` apenas quando ele é mais de 10 minutos posterior
à publicação **e** à criação do registro. Horários relativos ("2 horas atrás") usam um
"agora" fixo em modo fixture, para screenshot não mudar a cada dia.

### 7.9 Ordem de publicação: uma segunda mudança no Kal El

O Kal El lista por `updatedAt`. Depois da importação, isso é a ordem em que o importador
escreveu — a home abriria com uma matéria de 2019. Mudança no CMS, branch própria
(`feat/delivery-published-order`, sobre `feat/article-slug-filter`), não enviada:

- `order=published` (padrão continua `updated`: nenhum cliente existente muda), com
  cursor próprio por ordem — um cursor de uma ordem é recusado na outra;
- `offset` com `total`, para paginação numerada `1 2 3 4 … 24` como no kit;
- tags e entidades na listagem (o porte do `bb24988`, que existia só noutra branch) — sem
  isso o portal não enxerga as tags de layout na listagem;
- filtros de autor/categoria/tag como subconsulta, em vez de carregar milhares de UUIDs
  para um `IN (…)`;
- índice `(site_id, status, published_at DESC, id DESC)`, migração `0006`.

O portal continua correto **sem** ela: pede `order`/`offset`, e se a resposta vier sem
`total`, percorre o cursor até cobrir a página e ordena localmente.

### 7.10 Anúncios e "Mais como este" postos por regra

Dois 728×90 por matéria, só entre dois parágrafos, com pelo menos dois parágrafos antes,
nunca a menos de três blocos um do outro, mirando 40% e 75% do texto (`withAds`). "Mais como
este" depois do primeiro parágrafo, quando há texto dos dois lados e duas matérias para
oferecer. Cada slot tem nome acessível único ("Anúncio 3, 728 por 90"). Um teste achou, e
a regra corrigiu, o anúncio caindo entre o 1º e o 2º parágrafo de um texto curto.

### 7.11 Desvios pequenos e deliberados do protótipo

| Protótipo                                            | Site                                        | Por quê                                              |
| ---------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------- |
| Ícone de play em todo card de Games                  | só em vídeo                                 | ícone sem função (regra do kit)                      |
| Abas "Recomendados / Mais vistos / Recentes"         | só "Recentes"                               | não há dado de audiência; não se inventa             |
| Setas ‹ › na faixa de vídeo                          | ausentes                                    | ícone sem função                                     |
| "Ver Especiais" na seção "Animes \| Especiais"       | "Ver Animes" (seção fora da home, §7.31)    | o botão levaria a outra editoria que não a dos cards |
| Glifo de menu na faixa de editoria (≤900px) sem ação | abre "Nesta editoria" (`<details>`, sem JS) | ícone sem função                                     |
| Sem assinatura no celular                            | linha de autor abaixo do título até 900px   | a assinatura sumiria no mobile                       |
| Capa overlay `100vh`                                 | `clamp(360px, 62vh, 640px)` (doc 02)        | retrato de tela inteira é vetado no mobile (doc 06)  |
| Podcast no rodapé                                    | ausente                                     | não existe página de podcast                         |
| "newsletter semanal" / periodicidade                 | sem periodicidade                           | dado não confirmado (regra do kit)                   |
| "G" de compartilhar sem destino                      | abre rascunho no Gmail                      | ícone sem função                                     |
| Dois 728×90 no corpo da oferta, um logo após a foto  | só entre dois parágrafos seguidos           | doc 05: "nunca imediatamente após uma imagem"        |

### 7.12 O que a revisão do diff do kit mudou

O Codex CLI desta máquina não roda (0.151.0 recusa o modelo da conta); a revisão foi feita
por um revisor independente somente leitura, e o registro está em
`artifacts/codex-reviews/kit-inicial.md` e `kit-final.md` (ignorados pelo git). Achados
aceitos e corrigidos:

- **Divulgação comercial fora da oferta.** Publieditorial, campanha e produto cedido
  ficavam sem rótulo e com links sem `sponsored`. Agora `Disclosure` abre o texto
  ("Conteúdo patrocinado", "Publicidade", "Produto cedido para análise") e todo link do
  corpo é `sponsored nofollow` quando o artigo é comercial, em qualquer layout.
- **Paginação profunda sem teto.** Numa instância do Kal El sem a mudança de ordem, a
  página 9999 percorria o acervo inteiro. O caminho por cursor para em 20 chamadas
  (2 000 matérias); além disso a página é 404. `?page=` em tag, autor e ofertas passa pela
  mesma validação da rota (`parsePageQuery`: inteiro de 1 a 9999).
- **Artigo em outra editoria.** `/games/{slug}` de uma matéria de Cinema dava 404; agora é
  308 para a URL canônica — importa para posts do WordPress com várias categorias.
- **Tags reservadas** saíram do sitemap e dos redirects legados (terminavam em 404).
- **`/ofertas`** lista os três sinônimos da tag de oferta, não só o primeiro encontrado.
- **Deploy.** Compose publica a porta só em `127.0.0.1` (com `TRUST_PROXY` ligado, uma
  porta aberta deixaria forjar `X-Forwarded-For`); o Dockerfile lê o segredo de build com
  `node --env-file`, sem expansão de shell.

Mantido: o token de entrega continua com escopos `taxonomy.*.manage`, porque o Kal El não
tem escopo de leitura de taxonomia (proposta em KAL-EL-DISCOVERY).

### 7.13 O que a revisão do PR mudou antes do merge

Revisão independente do [MN_Next#1](https://github.com/maquinanerd/MN_Next/pull/1), feita
antes de subir o staging no Coolify. Achados aceitos e corrigidos:

- **B1 — a imagem só construía com um `.env.production` na máquina.** O `Dockerfile` exigia
  o _secret_ `portal_env`, e o build pack "Docker Compose" do Coolify não monta _secret_ de
  BuildKit. Agora o _secret_ é opcional: com ele, `node --env-file`; sem ele, os argumentos
  de build. Os `ARG` são só declarados no estágio de build — `ENV X=${X}` definiria como
  vazio o que ninguém passou, e uma variável definida, mesmo vazia, vence a do arquivo — e o
  estágio que roda não recebe nenhum. `docker-compose.coolify.yml` segue o compose do Kal El:
  sem `ports`, domínio por `SERVICE_URL_PORTAL_3000`, segredos de assinatura gerados pelo
  Coolify, `TRUST_PROXY=true`, healthcheck na liveness. `public/fixtures` saiu da imagem.
  Como esta máquina não tem daemon Docker, um job de CI (`image`) constrói a imagem em modo
  fixture e sobe o container a cada PR.
  - `SERVICE_BASE64_64_*`, e não `SERVICE_HEX_64_*`: é o gerador que o `SESSION_SECRET` do
    Kal El já usa naquele servidor (64 alfanuméricos, dentro dos 16–128 que o Kal El aceita
    para segredo de webhook). Um nome mágico que o Coolify não reconhecesse viraria variável
    vazia, e o build pararia na validação de ambiente.
  - Custo aceito: no Coolify o token de entrega chega ao build como argumento, e o Coolify
    injeta um `ARG` para cada variável do recurso em **todas** as etapas do Dockerfile,
    inclusive a final (no log do primeiro deploy: "Added 44 ARG declarations … added to 4
    stages"). O valor fica nos metadados da imagem naquele servidor (`docker history`),
    legível por quem tem acesso ao Docker do host — o mesmo grupo que já lê o token no
    ambiente do container em execução. A imagem não sai do servidor. Eliminar isso exige que
    o build deixe de ler o CMS com o token, ou que o Coolify monte _secret_ de build.
- **B2 — readiness verde com o contrato quebrado.** `?ready=1` consultava o `/health` do
  Kal El, que responde sem token. Agora faz a leitura autenticada, com `offset=0`, e exige
  `total`: um Kal El sem a ordem por publicação (kal-el#7) fica `contract: degraded`, 503. O
  fake do Kal El implementa `offset`/`total` e cursores marcados por ordem, como o #7, e tem
  um modo legado; o gate `test:kalel` sobe uma segunda cópia do build contra ele.
- **H1 — redirects de preview absolutos.** Atrás do proxy o servidor standalone monta
  `request.url` com `0.0.0.0:3000`, e `/api/preview` e `/api/preview/disable` mandavam o
  editor para lá. O `Location` agora é relativo, escrito à mão (`NextResponse.redirect`
  recusa URL relativa); os cookies de draft mode e do grant continuam indo, porque o Next os
  mescla em qualquer `Response`.
- **H2 — a cota do token era de quem quisesse gastar.** O Kal El dá 600 requisições por
  minuto por token, para o site inteiro. `/busca` para na página 5 (depois, 404) e conta
  buscas por cliente com `RATE_LIMIT_MAX`; acima dele mostra um aviso sem consultar o CMS,
  porque um Server Component não responde 429. O transporte espera um `retry-after` de até
  2 s, uma vez, e registra `kalel.read.rate-limited` quando desiste.
- **M1 — `kalel.contract.violation` nunca era escrito.** `KalElTransport.fromEnv()` deixava
  `onLog` vazio. O logger foi para `@mn/content` e o transporte o usa por padrão.
- **M2 — a janela de frescor do webhook recusava retentativas legítimas.** Removida, com
  `REVALIDATE_MAX_SKEW_SECONDS` (§3.4 e KAL-EL-DISCOVERY).
- **M3 — `robots.txt` congelado no build.** Agora é dinâmico, e fora de produção o
  middleware põe `X-Robots-Tag: noindex, nofollow` em toda resposta.
- **Baixo.** `/api/revalidate` recusa pelo `content-length` declarado antes de ler o corpo.
  `clientKey` confia no primeiro endereço de `X-Forwarded-For` com `TRUST_PROXY=true`: certo
  atrás do Traefik no padrão, que descarta o cabeçalho vindo do cliente e escreve o endereço
  real; errado atrás de um proxy que acrescenta ao valor recebido (RUNBOOK §4.5).

**H3 — fora deste PR, obrigatório antes de importar o acervo do WordPress.** O `context()`
do repositório Kal El carrega categorias, tags, autores e entidades inteiros e **percorre a
biblioteca de mídia inteira por offset** (`fetchMediaIndex`), uma vez por janela de
revalidação. Com o site vazio de hoje são poucas chamadas; com o acervo são centenas por
janela, contra os 600 por minuto do token, e a mídia além de `MAX_MEDIA_PAGES` some das
páginas sem erro nenhum. Precisa de leitura por ids no Kal El (`…/media?ids=`, e o mesmo
para tags) e de o repositório pedir só o que a página vai mostrar.

### 7.14 A virada antes do acervo, com o Cloudflare na frente (2026-09-16)

Registro da execução em [FINAL-VERIFICATION §4.3](./FINAL-VERIFICATION.md).

- **Virar antes de importar.** O RUNBOOK §5 punha a importação e o "zero 404" antes do DNS.
  Na hora da virada o WordPress já estava fora do ar: o DNS apontava para este servidor, onde
  nada atendia esses nomes, e só a home saía, de um cache antigo do Cloudflare. Esperar a
  importação deixava o site fora do ar; virar troca isso por 404 nas URLs antigas até a
  importação. O owner escolheu virar. Com isso, não existe mais rollback para o WordPress.
- **Raiz para `www` no Cloudflare, não no Coolify.** O redirecionamento do Coolify vale para o
  recurso inteiro e mandaria também o `sslip.io` para o `www`. A regra do Cloudflare pega só
  `https://maquinanerd.com.br/*`: 301, mesma rota, mesma query string.
- **O `sslip.io` continua no recurso.** O webhook do Kal El chega por ele, direto na origem,
  sem cache de borda nem proteção de bots do Cloudflare no caminho de uma chamada entre
  servidores. As páginas dele levam `canonical` para o `www`.
- **"Sempre usar HTTPS" desligado.** http → https sai do Traefik, com 302. Ligar faria o
  Cloudflare responder 301 antes da origem, mas o Let's Encrypt renova os certificados da
  origem pelo desafio HTTP-01, e o Traefik do Coolify só o atende na entrada http. Com o
  modo SSL "Completo", uma renovação que falhe não derruba o site; com "Completo (estrito)",
  derrubaria. O estrito já funciona hoje, mas pede antes essa garantia.
- **A Cache Rule do plugin do WordPress ficou.** "[DO NOT EDIT] WP Super Page Cache Plugin
  rules" torna `www.maquinanerd.com.br*` elegível para cache de borda, exceto `.xml`, `.xsl`,
  `robots.txt` e caminhos e cookies do WordPress. Com o Next, isso vira cache de borda pelo
  `s-maxage` de cada página (60 s na home e na matéria), e o `stale-while-revalidate` de um
  ano que o Next também manda não faz o Cloudflare servir página velha: vencido o prazo, a
  requisição seguinte vai à origem (`EXPIRED`, medido). O que o portal marca `private` ou
  `no-store` (busca, APIs, preview) sai `BYPASS`. Custo: uma publicação leva até cerca de um
  minuto para chegar ao `www`. Uma regra própria faria o mesmo com outro nome; apagar esta
  tiraria o cache de borda. Se o preview do portal passar a ser usado pelo `www`, a regra
  precisa excluir o cookie `__prerender_bypass` — a chave do cache ignora cookies, e a borda
  serviria ao editor a versão pública.
- **A chave do rate limit atrás do Cloudflare.** `clientKey` usava a primeira entrada de
  `X-Forwarded-For`. Atrás só do Traefik, a primeira é a única, escrita por ele. Com o
  Cloudflare na frente, passou a ser o servidor de borda: medido, seis requisições seguidas da
  mesma máquina nunca bateram no limite de cinco, porque chegaram por servidores diferentes.
  Um abusador se espalhava por vários baldes, e com isso caía a proteção da cota do token do
  Kal El (H2, §7.13), enquanto leitores diferentes na mesma borda dividiam um balde. Agora:
  - vale a **última** entrada, a que o proxy escreveu. É a mesma coisa atrás do Traefik, e
    continua certa atrás de um proxy que acrescenta ao que recebeu;
  - quando essa entrada é do Cloudflare, vale o `CF-Connecting-IP`. O Cloudflare é
    reconhecido pelas faixas publicadas, não por variável de ambiente: o mesmo build serve com
    o registro no proxy ou em "somente DNS", e de qualquer outro endereço o cabeçalho é
    ignorado, porque a origem é alcançável por fora do Cloudflare. Uma faixa nova do
    Cloudflare só junta os leitores dela no balde da borda até a lista ser atualizada;
  - IPv6 conta por /64, porque uma linha recebe o prefixo inteiro;
  - quando nenhum endereço se lê, o balde é o compartilhado `anonymous`, como sem
    `TRUST_PROXY`: limita demais em vez de limitar de menos.

### 7.15 H3 e a sessão de importação (2026-09-16)

O H3 (§7.13) deixou de ser pendência. Resolvido nos dois lados, com o acervo em mente:
41.318 artigos, ~70 mil mídias e ~45 mil tags (8.613 categorias rebaixadas mais 36.438 tags).

- **No Kal El** ([kal-el#12](https://github.com/maquinanerd/kal-el/pull/12)):
  `GET /media?ids=` (1 a 200) devolve exatamente essas mídias do site; `GET /tags` aceita
  `ids`, `slug` exato e `limit`/`offset` em ordem de nome, e continua um array;
  `GET /media/storage` informa o espaço livre de onde ficam os bytes de mídia.
- **No portal**, o contexto do mapper passa a ser da página, não do site:
  - categorias, autores e entidades — poucos — continuam inteiros;
  - tags e mídias são pedidas pelos ids que os artigos da página apontam: capa, imagens e
    galerias do corpo, imagem de compartilhamento, retrato dos autores creditados. Os ids vão
    ordenados e em chamadas de 200, para que duas páginas com as mesmas matérias dividam a
    mesma resposta em cache;
  - uma instância sem o filtro continua funcionando: para tags, a resposta com tudo é um
    superconjunto e o resultado sai certo; para mídia, a resposta traz linhas que ninguém
    pediu, e só então a biblioteca é percorrida como antes, com `kalel.contract.degraded` no
    log;
  - `listTags()` saiu do contrato do repositório, trocado por `findTags(slugs)`: os filtros de
    assunto de uma editoria procuram só os slugs dos assuntos dela, e o assunto de uma matéria
    já está entre as tags da própria matéria. O redirecionamento de URL antiga de categoria
    procura a tag pelo slug, sem ler a primeira página dela;
  - sitemaps: cada arquivo de artigos é lido por `offset` (50 chamadas de 100, cinco por vez)
    em vez de percorrer o acervo inteiro por cursor a cada arquivo; a contagem de arquivos sai
    do `total` de uma chamada; o sitemap de tags pagina o vocabulário de mil em mil; e o
    caminho de cada artigo usa só as tags reservadas de layout, lidas pelo slug, porque são
    as únicas que mudam uma URL.

**A importação em produção roda como uma sessão** (`scripts/acervo-import.ps1` →
`pnpm wp:import-session`), porque o que cerca a importação não pode depender de memória:

- **os webhooks do site são pausados.** Cada artigo importado emite um evento de publicação;
  41 mil revalidações gastariam o token de entrega do portal (600 por minuto) com a
  importação em vez de com os leitores. Um assinante pausado não recebe nada, e o cache do
  portal se renova sozinho pelas janelas de ISR;
- **um token de importação é criado com validade de 48 horas** e só chega ao processo do
  importador, pelo ambiente — nunca por argumento, arquivo ou log;
- **o importador roda duas vezes**, e a segunda precisa reportar `created: 0` (RUNBOOK §4.2.1);
- **sempre, com sucesso ou falha, os webhooks voltam e o token é revogado.** O que foi pausado
  e criado fica num arquivo de sessão antes da importação começar, e `-Recover` desfaz tudo
  se a janela for fechada no meio. A única credencial que o operador digita é a senha do
  owner, sem eco.

**Decisões do owner para a importação:** as imagens de terceiros dentro dos textos são
baixadas e hospedadas (revoga §4.10, com o risco de direito autoral aceito), e os posts sem
editoria são classificados automaticamente; o que não tiver classificação segura fica de fora,
numa lista.

### 7.16 O importador diante do acervo real (2026-09-17)

O que mudou no importador para a importação de produção
([RUNBOOK §4.2.2](./RUNBOOK.md)), e por quê.

**Três defeitos que teriam quebrado a importação**, corrigidos:

- o `externalKey` das mídias ia num campo do formulário, e o Kal El o lê da query string —
  nenhum upload seria reconhecido numa segunda passada;
- o `Idempotency-Key` levava dois-pontos, que o Kal El recusa com 400 — todo upload falharia;
- o índice de mídias parava em 200 páginas (40 mil linhas, contra 73 mil anexos) e tratava
  uma página com erro como a última.

Um 429 agora pausa todas as faixas até o `Retry-After`, em vez de virar falha.

**Imagens de terceiros** (`--external-images`, decisão do owner em §7.15):

- um pré-passe roda a transformação real sobre as matérias que serão importadas e junta as
  imagens que ela não resolve fora do domínio do site. No acervo são 32.145 URLs únicas, em
  61 hosts;
- o download conecta só ao endereço verificado (fecha o DNS rebinding), revalida cada
  redirect, corta no limite de bytes e exige imagem raster; no máximo 8 downloads ao mesmo
  tempo, 2 por host;
- a chave é `wp:external:<32 hex do sha256 da URL>`, com a query string preservada;
- o crédito mostrado ao leitor é o do veículo, não o do CDN: `Imagem: Screen Rant` para
  `static0.srcdn.com`;
- falha do terceiro (404, página HTML, host de exemplo) conta por host e não muda o código
  de saída; falha de gravação no Kal El conta como `failed`;
- depois que as imagens estão hospedadas, um `--apply` sem a flag é recusado antes de
  escrever, porque as matérias atualizadas perderiam as imagens.

**Posts sem editoria** (`--auto-desk`): cada categoria, tag e o título contam uma vez por
editoria, 2 pontos por palavra forte e 1 por média. Um post só é arquivado com 2 pontos ou
mais e pelo menos o dobro do segundo colocado. Medido sobre os posts que a redação arquivou,
com a editoria escondida, a regra concorda com ela em 95,7% dos de cinema, 97,6% dos de games
e 82,2% dos de séries. No acervo: 296 considerados, 124 arquivados (cinema 41, séries e TV 52,
games 28, quadrinhos 2, animes 1) e 172 de fora, listados em `auto-desk.json` — 107 sem
evidência, 40 de demonstração do tema, 11 de teste, 9 empates, 5 fracos.

**Posts publicados duas vezes.** 236 posts têm título normalizado e corpo byte a byte iguais
aos de um post anterior. São 234 matérias republicadas por automação, com `-2` ou `-3` no
slug e ids quase sempre vizinhos (mediana de distância 1), além de duas cópias de um post de
teste. Entra só o de menor id; a cópia é contada em `duplicatesSkipped`, listada em
`duplicates.json`, e o endereço antigo dela vai para o endereço novo do original pela tabela
de `redirects:build`. Cópia cujo original não foi importado falha junto com ele, e duas
matérias diferentes com slugs em colisão continuam falhando.

**Arquivos ausentes de `--uploads`.** 73.128 dos 73.158 originais estão no backup extraído
(12,9 GB). Dos 30 ausentes, 26 são as `demo-image` de 2018 do tema e 4 são arquivos soltos, e
nenhuma matéria importada usa qualquer um deles. Um arquivo ausente que nenhuma matéria
importada usa é pulado (`mediaMissingUnused`); um que alguma usa continua sendo falha.

**Espaço e ritmo.** Antes do primeiro upload o importador lê `GET /media/storage` e recusa
começar se o espaço livre for menor que a estimativa × 1,25. No acervo são 31,3 GB: 12,9 GB
medidos e 18,4 GB estimados a 600 KB por imagem de terceiro. As faixas (`--concurrency`,
padrão 4) mantêm a ordem que importa: posts que disputam um slug rodam em sequência, e o
checkpoint é gravado inteiro.

**Ensaio completo, sem rede, com as flags de produção:** 41.318 lidos, 40.910 a importar,
172 de fora, 236 cópias, 30 arquivos ausentes e sem uso, 32.145 imagens de terceiros,
`failed: 0`, em 346 s.

**Pendência editorial:** o post "Teste com Categorias" (wp 95007) tem editoria válida e entra
como matéria; a redação pode despublicá-lo no CMS.

### 7.17 O upload que guardava na memória cada imagem enviada (2026-09-17)

A importação de produção criou as 45 mil categorias e tags e começou a subir as imagens no
ritmo esperado, mas a memória do processo crescia junto com o que já tinha sido enviado: 6,6
GB depois de 26.960 imagens e 11 GB depois de 51 mil, numa máquina de 32 GB — com as 32 mil
imagens de terceiros (18,4 GB estimados) ainda pela frente. Não era estrutura do importador:
era uma cópia de cada arquivo já enviado.

A causa está no corpo do upload. `FormData` + `Blob` é o caminho natural para multipart no
Node, e o `Blob` copia os bytes para uma área nativa que o V8 não contabiliza. Como o coletor
decide quando rodar pelo que contabiliza, um upload terminado não gera pressão nenhuma: o
invólucro em JS é minúsculo, sobrevive aos ciclos jovens, e a cópia nativa fica presa até que
outra coisa provoque uma coleta completa — que não acontece num laço que quase só espera rede.

Medido aqui, 2.000 envios de 200 KB (391 MB no total) contra um servidor local:

| Corpo do upload                   | RSS no início | RSS no fim |
| --------------------------------- | ------------- | ---------- |
| `FormData` + `Blob` (como estava) | 61 MB         | 524 MB     |
| Buffer multipart (como ficou)     | 61 MB         | 120 MB     |

`multipartFile()` monta o corpo num Buffer — um ArrayBuffer que o V8 conta — e o arquivo
passa a ser coletado como qualquer outra alocação. Os bytes na rede são os mesmos: o teste em
`tests/unit/wp-kalel-target.test.ts` compara byte a byte com o que o `FormData` do undici
serializa, inclusive o escape de aspas, quebra de linha e acento no nome do arquivo, porque
quem aceita ou recusa esse corpo é o parser multipart do Kal El, e ele não tem ensaio. O corpo
é montado uma vez por upload, então uma repetição por 429 reenvia os mesmos bytes em vez de
copiar o arquivo outra vez.

Uma importação interrompida no meio disso não perde o que subiu: retoma com `-Recover` e o
mesmo comando ([RUNBOOK §4.2.2](./RUNBOOK.md)), e o Kal El devolve pelo `externalKey` a mídia
que já tem em vez de duplicá-la.

### 7.18 A primeira sessão de produção, e a segunda (2026-09-21)

A primeira passada da sessão de 2026-09-17 terminou às 18:45: 41.318 posts lidos, **40.907
matérias criadas**, as 73.128 mídias do acervo no Kal El, 31.019 imagens de terceiros
hospedadas (21.108 baixadas nesta execução e 9.911 já presentes da execução interrompida em
§7.17), 1.126 imagens de terceiros que o host não entregou, 236 cópias puladas, 124 posts
arquivados pelo `--auto-desk` e 172 de fora. E **20 falhas**, todas `VALIDATION_ERROR` do Kal El:

- **17 tags com nome acima de 80 caracteres.** Listas de títulos que uma automação arquivou
  como tag ("Múltiplos títulos de filmes (incluindo Jaws, Blade Runner: The Final Cut,
  Alien: Romulus, …)"); três delas também com o slug acima de 100;
- **3 matérias (wp 113552, 114755 e 116292) com um único parágrafo de 11.802 a 15.018
  caracteres**, acima dos 10.000 de um nó de texto — texto de automação sem quebra de linha.

Como desenhado, a sessão não rodou a segunda passada (ela só roda depois de uma primeira sem
falhas), retomou os webhooks e revogou o token.

**Achado no site, não na contagem:** o WordPress guarda nomes de termo com o `&` escapado, e a
importação os gravou assim. 235 tags — 83 categorias rebaixadas a tag e 152 tags, entre elas
"Deadpool & Wolverine", "Lilo & Stitch" e "Dungeons & Dragons" — apareciam no título da página
como `Deadpool &amp; Wolverine`. Nos textos, o mesmo acontecia em 1 título, 3 resumos
(`ser&aacute;`) e 8 textos alternativos.

O que mudou para a segunda sessão:

- **nomes de termo** são decodificados e cabem nos limites do Kal El — tag 80/100, categoria e
  autor 120/140 — cortados numa palavra, com "…", e o slug num hífen. Nenhum slug gravado muda:
  só passam do limite os 17, que nunca foram criados. O endereço antigo das três listas com slug
  acima de 100 deixa de resolver; são listas de títulos de um post cada;
- **as 235 tags gravadas com o nome escapado são renomeadas** (`PATCH /tags/:id`, só o nome),
  apenas enquanto o nome guardado for exatamente o que a importação escreveu: um nome que a
  redação mudou é da redação;
- **um nó de texto acima de 10.000 caracteres vira vários**, com as mesmas marcas, e o leitor vê
  o mesmo parágrafo. Legenda, crédito e texto alternativo de imagem acima do limite (2.000, 500 e 500) são cortados, em vez de recusarem a matéria inteira;
- **`toPlainText` decodifica numa passada só**, referências numéricas e nomeadas. A cadeia de
  substituições anterior também decodificava duas vezes: `&amp;lt;` virava `<`;
- **matéria que a redação editou no CMS** desde a importação fica como está, conta em
  `editedInCms` e é listada em `edited-in-cms.json`, sem falhar a execução. O site é publicado
  do Kal El desde 2026-09-17 e a redação edita matérias importadas todos os dias; contada como
  falha, cada edição impediria a sessão de chegar à prova de idempotência;
- **uma listagem de termos que falha interrompe a execução.** Antes ela virava uma lista vazia,
  e cada termo existente seria um 409 na criação.

O Kal El de mentira dos testes passou a recusar o que o real recusa — os limites de termo, o nó
de texto de 10.000 e os campos de imagem — e aceita `PATCH /tags/:id`. O WordPress de mentira
ganhou a tag escapada, a lista longa e o parágrafo gigante: o ensaio de ponta a ponta agora
teria falhado como a produção falhou.

**Ensaio com as flags de produção (2026-09-21):** 41.318 lidos, 40.910 a importar,
`failed: 0`, 17 nomes encurtados. As 124 decisões do `--auto-desk` e os 236 pares de cópias
são os mesmos da produção, post a post: nenhuma matéria muda de editoria — e portanto de
endereço — quando a segunda sessão reenviar os campos. E os 40.910 documentos, montados como o
importador os envia, passam no `documentV2Schema` do próprio Kal El.

### 7.19 Os endereços antigos respondiam um redirecionamento sem destino (2026-09-21)

**O que o Google recebia desde a virada (2026-09-16).** O endereço antigo de cada matéria —
`/{slug}`, o permalink do WordPress — era resolvido dentro da página `/[categoria]`, que o Next
guarda em cache (ISR, 120 s). O Next 15.5 guarda no cache o redirecionamento lançado durante
essa renderização e depois o serve como `308 Permanent Redirect` **sem o cabeçalho
`Location`**: o navegador segue pelo código da página, o robô não tem para onde ir. E os
endereços pedidos antes de a importação chegar à matéria ficaram com um 404 em cache, servido
"velho" por até um ano (`stale-while-revalidate`). Numa amostra de 40 endereços antigos, em
2026-09-21, **nenhum** chegava à matéria: 34 respondiam 404 e 6 o 308 sem destino.

O teste de ponta a ponta existia e passava: pedia o endereço uma vez só, e a primeira resposta
— renderizada na hora — sai certa. O defeito é da segunda em diante, que vem do cache.

**Primeira tentativa, descartada:** chamar `connection()` antes do redirecionamento, para tirar
só essa resposta do cache. Numa rota ISR o Next responde 500 (`DYNAMIC_SERVER_USAGE`) — uma
rota decidida estática no build não pode virar dinâmica na hora. O teste local pegou antes de
ir para o ar.

**O que ficou:**

- o `middleware.ts` reconhece um trecho único que não é editoria nem rota do site e o reescreve
  — o endereço continua o antigo — para `/legado/[slug]`, renderizada sempre na hora
  (`force-dynamic`), que redireciona com destino (308) ou responde 404;
- a página 1 de uma listagem (`/page/1`, `/cinema/page/1`) é redirecionada no próprio
  middleware (308), sem passar pela página em cache;
- matéria pedida em outra editoria, e oferta pedida como matéria, respondem com `Moved`: um
  `refresh` instantâneo — que o Google lê como redirecionamento permanente — mais o canonical
  da matéria, que já aponta para o endereço certo. Essas páginas continuam em cache, e isso
  sobrevive ao cache;
- `/2026/08/19/`, arquivo de um dia no WordPress, deixou de ser lido como uma matéria de nome
  "19".

Os testes de ponta a ponta agora pedem cada endereço **três vezes** e exigem o destino em todas.

**Depois do deploy:** limpar o cache da Cloudflare, que guardou os 404 e os 308 sem destino.

Conferido depois: a Cloudflare não guardou nada disso. As páginas saem com `s-maxage=60` e os
redirecionamentos do `/legado` com `no-store` (`cf-cache-status: BYPASS`), então nada velho
sobrevive mais de um minuto na borda, e a limpeza manual do cache não foi necessária.

### 7.20 SEO P1 e o que a revisão dele mudou (2026-09-21)

O diagnóstico de SEO ([SEO-DIAGNOSTICO.md](./SEO-DIAGNOSTICO.md) §3.3) apontou T4 a T9. O PR #10
os corrige:

- **Capas.** Rota `/media/{id}/{variante}-v1.jpg`: recortes 16:9, 4:3 e 1:1 com 1200 px, em
  JPEG, pela região mais saliente (`sharp`, `attention`). O `NewsArticle` declara os três; o
  `og:image` é o 16:9. A imagem social escolhida pela redação sai como `social-v1.jpg`: JPEG nas
  proporções dela, sem corte, porque foi composta para o card.
- **Autor.** Matéria sem autor assina "Redação Máquina Nerd" na página e tem a organização
  como `author` no JSON-LD; autor com redes ganha `sameAs`.
- **Datas.** `dateModified`, `article:modified_time` e o `lastmod` do sitemap são a última
  edição, ou a publicação. A regravação da importação não conta.
- **Tags.** A página de tag com menos de 5 matérias é `noindex, follow`. O sitemap de tags
  lista só os hubs das editorias que passam desse limite, pela mesma conta
  (`lib/content/tags.ts`). Nenhuma URL é enviada e excluída ao mesmo tempo.
- **Sitemaps.** Sem `lastmod` no índice e nas taxonomias, porque nada registra quando mudaram.

A revisão independente do diff (o Codex não roda nesta máquina, §7.12) mudou, antes do merge:

- **A rota de recorte custa pouco por pedido e roda pouco de cada vez.**
  - Query string vira 301 para o endereço limpo: a Cloudflare usa a query na chave do cache,
    e cada `?x=n` seria um recorte novo.
  - No máximo 2 recortes simultâneos e 32 na fila; acima disso, 503 com `Retry-After`. Quem
    desiste enquanto espera sai da fila sem gastar leitura no CMS.
  - O download do original tem 10 s. Um CMS travado devolve o lugar na fila em vez de
    segurá-lo pelos ~100 s que a Cloudflare espera.
  - O original é lido até 25 MB e decodificado até 40 MP (`MAX_SOURCE_PIXELS`). O mesmo limite
    decide se a URL do recorte é publicada; acima dele, a página usa o original.
  - `failOn: 'none'`. A segunda revisão provou que `'truncated'` ainda recusa um JPEG que
    termina antes da hora, comum no acervo antigo e aberto por qualquer navegador. Quem protege
    o decodificador são os limites de bytes e pixels.
  - Nenhum ajuste global do sharp (`concurrency`, `cache`): ele vale para o processo inteiro e
    deixaria o `next/image` mais lento.
- **O sitemap de tags lê os hubs de 4 em 4.** Um hub que o CMS não responde fica de fora e vai
  para o log; o arquivo sai com cache de um minuto, em vez de um 500. Só indisponibilidade
  degrada: contrato divergente ou erro nosso continua lançando, como em `discovery()`.

Ficaram, por serem de baixo impacto: quem desiste enquanto espera continua ocupando lugar na
fila até a vez dele (sai sem trabalho, mas conta para o limite de 32); e os 10 s do download
incluem a leitura dos metadados da mídia. Um original com menos de 40 MP mas mais de 25 MB — um
PNG enorme — ainda ganha URL de recorte e recebe 422, porque o CMS não informa o tamanho em
bytes ao portal.

- **A versão está no nome do arquivo** (`-v1`). O recorte é imutável por um ano em todas as
  camadas; mudar tamanho, qualidade ou estratégia exige trocar `RENDITION_VERSION`.
- **As janelas de importação valem só para o acervo** (`externalKey` `wp:post:*`). Matéria
  publicada no Kal El mantém todas as edições, dentro de janela ou não. Para matéria importada,
  toda escrita dentro de uma janela é a importação, inclusive a de um post que o WordPress
  publicou no dia da primeira sessão.
- **A segunda janela fica aberta até 2026-10-31**, porque a segunda sessão ainda não rodou.
  Quando ela terminar, a janela deve ser estreitada para o horário real. Se a sessão rodar
  depois de 31/10, estender antes.
- **A fixture segue o mesmo contrato de `lastmod`** do repositório do Kal El.
- **A CI prova, dentro da imagem de produção (Alpine), o caso real**: decodificar um AVIF,
  recortar com `attention` e gravar JPEG.

### 7.21 A queda de 2026-09-21 e o endereço antigo em um salto

**A queda.** O site ficou fora do ar das 19:56 às 23:45 UTC. Não foi o código:

1. No deploy do PR #9 o build passou, mas o Docker travou ao remover o contêiner antigo
   ("removal ... already in progress"). O portal ficou sem contêiner.
2. O rollback do Coolify não reaproveita a imagem anterior: remonta a partir do commit. Esse
   build falhou pelo limite de requisições do Kal El (429, ainda com 500 matérias pré-renderizadas).
3. O novo Redeploy do mesmo commit (40 matérias pré-renderizadas) subiu normalmente.

O portal respondeu 503 o tempo todo, o código certo para uma indisponibilidade passageira.
Na primeira meia hora depois da volta, parte das requisições pela Cloudflare levou de 7 a 60 s,
com a origem respondendo em menos de 1 s quando chamada direto; normalizou sozinho.

Para a próxima vez:

- um deploy que falha **no build** não derruba nada, porque o contêiner antigo continua no ar;
- um deploy que trava **na troca de contêiner** derruba: conferir o site logo depois de cada
  deploy e, se cair, mandar Redeploy de novo em vez de rollback;
- rollback só serve para um commit cujo build passe hoje.

**O endereço antigo em um salto.** Todo permalink do WordPress terminava em `/`. O Next tirava a
barra com um redirecionamento próprio e só depois o middleware mandava para a matéria: dois
saltos. Com `skipTrailingSlashRedirect`, o próprio middleware tira a barra antes de decidir
(tabela, página 1, permalink antigo); para os demais endereços com barra, responde 308 para a
versão sem ela, como o Next fazia.

As URLs de destino são montadas com `URL`, não com `request.nextUrl.clone()`. O clone lembra que o
pedido terminava em barra e a recoloca: `/filmes/` iria para `/cinema/`, mais um salto.

### 7.22 Imagens antigas, IndexNow e um teste que gravava o estado real (2026-09-22)

**Imagens antigas (T11).** Toda imagem do WordPress morava em `/wp-content/uploads/…`, e
esses endereços continuam no Google Imagens, em páginas de outros sites e em links antigos.
`pnpm media-redirects:build` cruza o dump (o caminho real de cada anexo,
`_wp_attached_file`) com o estado da sessão de importação (`wpMedia:<id>` → id no Kal El) e
grava `data/legacy-media.tsv.gz`: 76.018 caminhos, 2,6 MB comprimidos. São 73.128 anexos e
2.901 originais por trás de um `-scaled`; 41 anexos não foram importados.

A rota `app/wp-content/uploads/[...path]` tenta, pela ordem (`lib/legacy-media.ts`):

- o caminho pedido;
- o original de onde saiu um tamanho (`-300x169`);
- o original por trás de `-scaled` ou `-rotated`.

Antes disso, tira o `.webp` que um plugin acrescentou. Se achar, responde 301 para
`/media/{id}`; se não, 404. Não há chamada ao CMS: a tabela é lida uma vez e fica em memória.
O redirecionamento fica uma semana em cache na Cloudflare, e o 404, uma hora. Numa amostra de 20
entradas, os 20 ids existem em produção.

**Primeira versão, descartada na revisão:** buscar a imagem pelo nome no Kal El (`q`). A
biblioteca também guarda 21 mil fotos copiadas de outros sites com o nome original, e o editor
do WordPress repete `image-1.png` todo mês. A busca mandaria endereços antigos para a foto de
outro site, sem paginação e com `_` virando curinga no `ilike`. A pasta do mês, que só a
tabela conhece, é o que separa duas `image-1.png`.

**Depois da segunda sessão:** gerar a tabela de novo com o estado dela
(`--import-state artifacts/migration/producao/state.json`) e commitar.

**IndexNow.** Depois de responder a uma entrega do webhook de publicação, o portal lê o
endereço canônico da matéria no CMS e avisa o IndexNow (Bing, Yandex, Seznam, Naver):

- só para uma matéria publicada nas últimas 48 horas (`worthAnnouncing`), decidido pelo
  `publishedAt` assinado, antes de qualquer leitura. O Kal El também entrega
  `article.published` e `article.updated` para cada matéria que uma sessão de importação
  grava, dezenas de milhares de matérias antigas, e avisar essas inundaria os buscadores e
  gastaria o limite de requisições do token que o site inteiro divide;
- só em produção, e com 5 s de prazo;
- uma falha vai para o log e nunca derruba a entrega (`after()` do Next);
- a chave é pública por definição: está em `lib/indexnow.ts` e é servida em
  `/{chave}.txt`, a partir de `public/`, com um teste garantindo que as duas são iguais.

O Google não participa do IndexNow; para ele continuam o sitemap e o sitemap de notícias.

**Um teste gravava o estado real da importação.** Dois casos de
`tests/integration/wp-import-end-to-end.test.ts` rodavam o importador sem `--state`, e ele
gravava o arquivo padrão, `artifacts/migration/state.json`. Numa rodada local de 2026-09-22 isso
aconteceu, com um estado vazio. A segunda sessão usa `artifacts/migration/producao/state.json`,
então não teria sido afetada, mas o defeito existia. Agora cada caso grava numa pasta
temporária própria.

### 7.23 AdSense nos espaços que o kit já reservava (2026-09-22)

O portal foi desenhado com publicidade desde o kit: caixas de tamanho fixo, com o rótulo
"Publicidade" e a medida escrita no meio, para que a página nunca mexesse quando um anúncio
chegasse. Elas estavam vazias. Ligar o AdSense foi preencher essas caixas, não acrescentar
um lugar novo.

**Ambiente decide, código não.** Três variáveis públicas, lidas no build:
`NEXT_PUBLIC_ADSENSE_CLIENT` (o id do publisher), `NEXT_PUBLIC_ADSENSE_TEST` e um
`NEXT_PUBLIC_ADSENSE_SLOT_<FORMATO>` por tamanho. Sem o id do publisher nenhuma linha do
Google é carregada e a caixa continua o retângulo cinza — que é o padrão do
desenvolvimento, onde uma impressão seria tráfego inválido. Em staging, o modo de teste
(`data-adtest="on"`) exercita o layout com criativo de teste, sem contar impressão nem
receita. Um formato sem id fica vazio, então dá para ligar um de cada vez.

**Por forma, não por tamanho fixo.** A coluna lateral mede 292 px a 1440 px de viewport, e
a caixa é `max-width: 100%`. Um bloco fixo de 300×250 simplesmente não serviria ali —
ficaria vazio em toda tela menor que o formato. Cada `<ins>` pede um formato responsivo
(`rectangle`, `vertical`, `horizontal`) com `data-full-width-responsive="false"`, então o
Google encaixa o melhor criativo que cabe na coluna e nada escapa dela no celular
(conferido em 375 px: nenhum scroll horizontal).

**Reserva com `min-height`, não `height`.** Um criativo um pouco mais alto que a medida do
kit cresce a caixa em vez de ser cortado — cortar anúncio é violação de política. Mais
baixo, a reserva continua exatamente como estava, e o CLS segue zero.

**Consentimento.** `ConsentGate` já existia e o texto dele promete publicidade
personalizada só com autorização. Um script inline constante, antes do carregador, declara
`window.adsbygoogle` e liga `requestNonPersonalizedAds` enquanto não houver
`mn-consent=accepted`; o carregador leva `data-npa-on-unknown-consent`. Recusar não tira a
publicidade, tira a personalização — que é o que a LGPD pede e o que a barra diz.

**CSP.** A política não foi afrouxada: os hosts do Google entraram nomeados em
`script-src`, `img-src`, `frame-src` e `connect-src` (`ADSENSE_CSP`), e só num build que
tem id de publisher. Um portal sem anúncio mantém a política estreita de antes.

**`ads.txt` gerado, não estático.** `/ads.txt` responde a partir do id configurado
(`google.com, pub-…, DIRECT, f08c47fec0942fa0`) e dá 404 num deploy sem anúncio, em vez de
declarar um vendedor que o site não carrega.

**O atributo do espaço mudou de nome.** A reserva era marcada `data-ad-slot`, que é
justamente o atributo que o AdSense lê do `<ins>`. Dois elementos com o mesmo nome deixam
todo seletor ambíguo — o nosso e o do Google —, então a reserva virou `data-ad-reserva`.

### 7.24 Vídeo do robô publicado como URL no texto (2026-09-25)

`/cinema/clayface-ganha-trailer-final-e-confirma-tom-de-horror-no-dcu-2` mostrava
`https://www.youtube.com/watch?v=KCR-rz0YfD4` como parágrafo, no lugar do player.

**Causa, no robô (MN-Prime).** O pipeline entrega todo vídeo como
`<p>https://www.youtube.com/watch?v=ID</p>` — a convenção do oEmbed do WordPress, que fazia
o player a partir de uma URL numa linha própria. O conversor do Kal El só reconhecia a URL
dentro de uma `<figure>`, e a própria normalização do pipeline desfaz essa `<figure>`. O
documento chegava ao Kal El com a URL como texto. Corrigido lá (`app/kalel/document.py`,
`_bare_video_paragraph`).

**Por que também aqui.** O robô grava o `document` só na criação e nunca o reenvia, então as
matérias que já saíram continuariam com a URL. `mapDocument` passa a tratar um parágrafo que
é **só** a URL de um vídeo do YouTube (`watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, id de
11 caracteres) como `embed` — a mesma regra que o importador do WordPress já aplica ao
auto-embed (`scripts/wp/transform.ts`). Frase que menciona um vídeo, URL de canal e id
malformado continuam parágrafo. Nenhum dado é reescrito no Kal El: a correção vale na
leitura, e a matéria antiga passa a mostrar o player assim que o cache dela vence.

### 7.25 Google Analytics 4 de volta, atrás do consentimento (2026-10-30)

O site ficou sem Analytics desde a virada de 2026-09-16: a medição vinha do plugin
MonsterInsights do WordPress, que saiu junto com ele. A propriedade continuava lá
("Máquina Nerd", conta `141309275`), com três fluxos da Web e nenhum dado nas últimas 48 h.

**Qual fluxo.** `Máquina Nerd – GA4` (`G-CQ0S5G3DY9`, fluxo `2588796622`), porque é o que
está vinculado ao Search Console (`sc-domain:maquinanerd.com.br`, desde 2026-03-31): os
relatórios de busca orgânica do GA4 cruzam o Search Console com as páginas de destino
**desse** fluxo. Os dois fluxos do MonsterInsights alimentam a mesma propriedade, então o
histórico não se perde por não usá-los. O id entra por `NEXT_PUBLIC_GA_MEASUREMENT_ID`,
público e lido no build, como os do AdSense; sem ele nada carrega.

**Consentimento "básico".** A barra de privacidade promete medir audiência só com
autorização, então o `gtag.js` nem é baixado antes do "Aceitar todos"
(`lib/analytics.ts`). Aceitar no meio da visita liga a medição sem recarregar; recusar
depois manda `consent update` negado ao script já carregado. O modo "avançado" do Consent
Mode (pings sem cookie antes do aceite, para o Google modelar quem recusou) daria números
maiores, mas contradiz o texto da barra e da política de privacidade — fica como decisão do
dono, não do código. Consequência: o GA4 conta só quem aceitou; o Search Console continua
sendo a fonte de verdade do orgânico. Uma recusa depois do aceite, no mesmo documento, liga
também o opt-out do gtag (`ga-disable-<id>`): `consent update` sozinho só para os cookies, e
a tag já carregada seguiria mandando pings sem cookie — justamente o modo avançado.

**Pré-visualização fora.** `/preview/*` nunca é medida: o endereço leva o slug de uma
matéria não publicada, quase sempre a manchete, e só a redação abre essas páginas.

**Navegação entre páginas.** A métrica otimizada do fluxo já conta "alterações na página de
acordo com os eventos do histórico", que é como o App Router troca de página. Por isso o
código não manda `page_view` por rota — mandaria em dobro.

**CSP.** Só num build com id: `script-src` ganha um host nomeado
(`www.googletagmanager.com`); `connect-src` e `img-src` ganham os curingas de subdomínio que
o próprio Google documenta (`*.google-analytics.com`, `*.analytics.google.com`,
`*.googletagmanager.com`), porque o GA4 escolhe o host regional de coleta na hora. Uma lista
nomeada que errasse um host derrubaria page views sem erro visível. `script-src` continua
sem curinga.

**Páginas institucionais.** `/cookies` lista `_ga`/`_ga_<id>` e diz o que o AdSense grava;
a política de privacidade diz o que o Google Analytics recebe. A revisão do PR corrigiu uma
promessa antiga das duas páginas: o AdSense carrega para todos (sem aceite, só não
personaliza) e o Google pode gravar cookies dele para frequência e antifraude — o texto dizia
que nada além do `mn-consent` existia sem aceite.

**Revisão.** O Codex CLI respondeu 401 (login vencido na máquina); a revisão foi feita por
um agente independente, sem acesso às minhas conclusões. Dos seis achados, cinco foram
corrigidos. O sexto — `docker-compose.prod.yml` passa o build arg vazio quando a variável
não está no shell, o que esconde o valor do `.env.production` — é o mesmo padrão dos
`NEXT_PUBLIC_ADSENSE_*` e não afeta o Coolify, que é a produção; fica registrado aqui.

### 7.26 Toda capa do site respondia 503 "Busy" (2026-10-30)

A auditoria de SEO achou `og:image` e as imagens do `NewsArticle` — os recortes
`/media/<id>/16x9-v1.jpg`, `4x3-v1.jpg`, `1x1-v1.jpg` — respondendo `503 Busy` em 0,3–0,9 s,
16 de 16 tentativas em capas diferentes, com o portal saudável (`/api/health?ready=1` ok).
Sem essas imagens o Google não tem a imagem grande para o Discover, as Principais notícias
e o Google Imagens, e as prévias em redes sociais saem sem foto. O contêiner estava no ar
desde o deploy de 2026-10-01.

**Mecânica.** A rota desenha os recortes numa fila de 2 vagas e 32 lugares de espera
(`lib/renditions.ts`). Nada limitava quanto tempo um trabalho segurava a vaga: o prazo de
10 s valia só para o download, por `AbortSignal.any` com `AbortSignal.timeout`, e o desenho
no `sharp` não tinha prazo nenhum. Dois trabalhos que nunca terminaram prenderam as duas
vagas; quem chegou depois esperou para sempre, e o leitor que desistia continuava ocupando
o lugar na fila até chegar a vez dele — que nunca chegava. Com os 32 lugares tomados, todo
pedido novo recebia 503 na hora. Qual dos dois passos travou não dá para saber sem os logs
do contêiner, que o token do MCP não lê; a correção fecha os dois.

**Correção.**

- A fila tem prazo duro por trabalho (`RENDITION_DEADLINE_MS`, 20 s): passado o prazo, a
  vaga vai para o próximo, termine o trabalho ou não, e a rota responde `504` com o log
  `media.variant-timeout`.
- O trabalho recebe um sinal que aborta no prazo ou quando o leitor sai, de um
  `AbortController` com `setTimeout` comum — sem `AbortSignal.any`/`AbortSignal.timeout`,
  que o Node referencia fracamente —, então o download é cancelado de verdade.
- O leitor que desiste sai da fila na hora, em vez de guardar o lugar.
- O `sharp` recebe `timeout` de 10 s: o prazo da fila libera a vaga, mas só isso libera a
  thread do libvips, que o otimizador de imagens do Next divide com a rota.
- Fila cheia vira o log `media.queue-full` (no máximo um por minuto), com as contagens.

O deploy deste PR troca o contêiner e destrava as capas na hora; os testes de
`tests/unit/renditions.test.ts` reproduzem o trabalho que nunca termina e o leitor que
desiste.

### 7.27 Ajustes de SEO da auditoria de 2026-10-30

- `/sitemap/categories.xml` deixa de listar `/filmes` e `/series`, editorias do WordPress
  que o Kal El ainda tem como categoria mas cujo endereço só redireciona.
- `/category/filmes` e `/categoria/series` vão direto a `/cinema` e `/series-e-tv`, em um
  salto em vez de dois.
- `/{slug}/amp/`, a cópia AMP de um post do WordPress, resolve como o próprio post, no
  mesmo salto, em vez de 404.
- Matéria sem meta description e sem resumo (parte do acervo importado) usa o primeiro
  parágrafo, cortado em 160 caracteres, em vez de sair com a descrição vazia.

### 7.28 A Montserrat sai do repositório, não do Google Fonts (2026-10-30)

Em 2026-10-30 o CI caiu três vezes no mesmo ponto: o `next build` busca a Montserrat em
`fonts.googleapis.com` (era `next/font/google` no `app/layout.tsx`) e a busca falhou com
`An error occurred in next/font` / `Cannot read properties of null (reading '1')`,
derrubando a11y, e2e e a imagem de contêiner até alguém reexecutar. O deploy do Coolify
faz o mesmo download no build, então a mesma falha impediria um deploy.

**O que mudou.** A fonte vem de `app/fonts/`, por `next/font/local`
(`app/fonts/montserrat.ts`). Os cinco `.woff2` são exatamente os que o Google servia ao
`next/font/google` (Montserrat v31, byte a byte; em `/_next/static/media/` o hash no nome
é o mesmo, só cai o sufixo `-s`, que o Next acrescenta quando ele mesmo gera o fallback):
um arquivo variável por escrita — latin, latin-ext, vietnamese, cyrillic, cyrillic-ext. O build anterior já hospedava os cinco; `subsets`
só escolhia quais pré-carregar. A licença é a SIL OFL 1.1 (`app/fonts/OFL.txt`).

**Por que cinco chamadas.** O Google declara cada arquivo com o seu `unicode-range`, e é
isso que faz o navegador baixar só o arquivo do caractere que aparece. O `next/font/local`
aceita um `unicode-range` por chamada, então cada escrita é uma chamada, todas com a mesma
família `Montserrat` (o Next 15 não troca o nome da família por um hash). Elas vêm na ordem
do Google: onde duas faixas dividem um caractere (U+0304, U+0308, U+0329…), vale a face
declarada por último, que é a latin. Latin e latin-ext seguem marcadas para pré-carga,
como antes. As cinco declaram a mesma `--font-montserrat` e as cinco classes vão no
`<html>`: é isso que põe o `@font-face` de cada escrita na página, em qualquer ordem.

**Pesos.** O Google declarava seis faces por arquivo (300 a 800), todas apontando para o
mesmo arquivo variável; aqui é uma face com a faixa `300 800`. Para os pesos que o sistema
usa (300, 400, 500, 600, 700, 800) o resultado é o mesmo: o eixo `wght` recebe o peso
pedido. Um peso intermediário, que o código não usa, sairia no valor exato em vez de
arredondar para a face mais próxima.

**Fallback.** `Montserrat Fallback` (Arial com `size-adjust`) é declarado à mão em
`app/fonts/montserrat-fallback.css`, com os números que o `next/font/google` gerava
(ascent 85,79 %, descent 22,25 %, line-gap 0 %, size-adjust 112,83 %). O
`adjustFontFallback` do `next/font/local` mede o arquivo com o fontkit, e a instância
padrão do arquivo variável é a Thin: daria size-adjust de 110,19 %, um Arial mais estreito
que o de hoje enquanto a fonte carrega e nos caracteres que a Montserrat não tem.

**Como foi verificado.**

- Build do zero com cada processo Node do build (22) registrando toda resolução de DNS e
  conexão de rede e recusando `fonts.googleapis.com`/`fonts.gstatic.com`: passou, sem
  nenhuma conexão de rede. O CSS gerado tem as cinco faces com os mesmos arquivos e as
  mesmas faixas do build anterior, e o mesmo fallback.
- Comparação pixel a pixel, tolerância zero, das 48 capturas da suíte visual (12
  superfícies × 4 larguras) entre o build anterior e o novo: 47 idênticas. A outra
  (`materia-oferta`, 1440) difere só na foto do produto, que varia do mesmo jeito entre
  duas execuções do build anterior.
- `pnpm test:visual` contra as baselines do repositório: 68 de 68; `pnpm test:e2e` (com
  a11y): 378 passaram, nenhum falhou.

**Pré-carga.** O Next só preenche o manifesto de fontes quando o caminho do loader tem
barras `/`: num build no Windows nenhuma fonte é pré-carregada, antes e agora; no Linux (CI
e Coolify) vão no `<link rel="preload">` os arquivos latin e latin-ext, como antes. Sem o
sufixo `-s`, a página deixa de levar `<meta name="next-size-adjust">`, uma marca que o Next
põe para as estatísticas do Google e que não muda nada na página.

**Para não voltar.** O ESLint recusa `import … from 'next/font/google'`
(`no-restricted-imports`). `tests/e2e/fonts.spec.ts` confere que a família `Montserrat`
desenha as cinco escritas, que `--font-montserrat` é `Montserrat, Montserrat Fallback` e
que só latin e latin-ext são pré-carregadas: a suíte visual não veria uma escrita sumir,
porque os fixtures são texto latino, e a família única depende de o Next não trocar o nome
da família por hash.

**Revisão.** O Codex CLI respondeu 401 (login vencido); a revisão foi feita por um agente
independente, sem acesso às minhas conclusões. Nenhum achado bloqueante; os três de baixa
gravidade foram aceitos: o texto desta seção dizia que os nomes dos arquivos não mudavam e
que o manifesto de fontes ficava vazio (só no Windows), e faltava um teste que protegesse a
família única — é o `fonts.spec.ts`. A segunda passada pediu que o teste exigisse a
pré-carga no Linux em vez de aceitar também a lista vazia, e que pulasse folhas de estilo
de outra origem; os dois entraram, e nada ficou bloqueando.

### 7.29 OpaPreço Ads no lugar do AdSense (2026-10-31)

O site `maquina-nerd` está cadastrado e aprovado para a Shopee no OpaPreço. A partir deste
build a publicidade do portal é só OpaPreço Ads: ofertas da Shopee escolhidas pelo assunto
da página, com o aviso "Link de afiliado". O AdSense saiu inteiro (§7.23 fica como
histórico): script, `ca-pub`, `ads.txt`, `AdSlot`/`AdPush`/`adsense.ts`, os formatos
`AD_FORMATS`, os hosts do Google na CSP e as seis variáveis `NEXT_PUBLIC_ADSENSE_*` do
Dockerfile e dos composes. O AdSense não fica como reserva de slot vazio.

**Quem faz o quê.** O OpaPreço decide oferta, componente, preço, link e rastreio; o script
dele (`https://opapreco.com.br/v1/ads/sdk/opapreco-ads.js`) reserva a altura, pede o
anúncio, desenha, colapsa quando não há oferta e conta impressão e clique por beacon. O
portal só diz onde está o slot e de que página: `<op-slot slot-key site-key endpoint
section tags content-id>` (`packages/ui/src/ads/OpaPrecoAd.tsx`, com o elemento declarado
em `React.JSX.IntrinsicElements` por `op-slot.d.ts`). Não há `/go/`, redirect nem link em
volta do slot: o clique vai direto para `s.shopee.com.br`. Nenhum estilo do anúncio é
sobrescrito, e o pedido não leva cookie nem identificador do leitor.

**Posições, no máximo quatro por matéria.** Nos três layouts (padrão, overlay, oferta):
`article-top` logo abaixo da linha fina, nunca acima do título; `article-inline-01` depois
do 2º parágrafo (ou do 3º, quando o 2º encosta numa imagem, intertítulo ou citação);
`article-inline-02` com pelo menos três parágrafos entre ele e o primeiro, mirando 60% do
texto e sempre com um parágrafo depois; `article-bottom` depois do texto, antes da próxima
matéria e das relacionadas. A regra dos dois do meio é `withAds` (`lib/content/map.ts`),
pura e testada. Brand safety (§ tags sensíveis) e a pré-visualização não pedem anúncio.

**`sidebar` só onde existe barra lateral de desktop.** As matérias não têm coluna à
direita (o protótipo do layout padrão é trilho do autor · texto · nada), e o quinto slot
estouraria o máximo de quatro; o `sidebar` ficou no lugar do 300×600 fixo ao lado da lista
"Mais do Máquina Nerd" (home, editorias, tags, autor, ofertas). A coluna só existe de
1024 px para cima, que é o desktop do OpaPreço; abaixo disso o slot nem pede anúncio, e a
lista ocupa a largura em vez de deixar 1/4 vazio no tablet.

**Os blocos sem slot equivalente saíram.** O 970×250 do meio da home, o 728×90 a cada três
notícias do feed, os 300×250 das colunas laterais da abertura e o 300×600 do grid
patrocinado não têm posição no OpaPreço (os cinco slots são fixos no contrato v1.1.0).
Deixar a caixa cinza seria um buraco com "Publicidade" escrito.

**Hidratação.** O script entra por `next/script` `afterInteractive`, não por uma tag
`async` no HTML. Definido antes da hidratação, o `<op-slot>` já teria o esqueleto do
OpaPreço dentro quando o React chegasse; o React acharia filhos que não desenhou e o erro de
hidratação refaria a página inteira no cliente. Com `afterInteractive` o arquivo é
pré-carregado desde o início e só executa depois do commit da hidratação. O `key` do slot é
o id da matéria + o slot: o elemento lê os atributos uma vez, ao conectar, então a
navegação no cliente precisa de um elemento novo para a matéria nova.

**CLS.** A folha de estilo do OpaPreço vai no `<head>` do HTML do servidor (React
`precedence`) porque é ela que reserva a altura de cada slot por `slot-key` e viewport.
O espaçamento fica num invólucro (`.mn-op`), que devolve a margem quando o slot colapsa
(`app/globals.css`), e o parágrafo depois de um anúncio voltou a ter o próprio `1em` — as
margens colapsam com os 32 px do anúncio enquanto ele existe, e o texto fecha sozinho
quando não há oferta. `preconnect` com `crossorigin` abre cedo a conexão anônima do pedido
de anúncio (o slot dá 1,5 s ao servidor antes de colapsar).

**CSP.** `https://opapreco.com.br` em `script-src`, `style-src`, `connect-src` e `img-src`,
mais `https://cf.shopee.com.br` só em `img-src`: o servidor do OpaPreço aceita servir a foto
do produto direto do CDN da Shopee quando não a espelhou em `/media` (`opaPrecoCsp`).
`frame-src` continua com os dois players. Sai da política junto com os slots num build com
`NEXT_PUBLIC_OPAPRECO_ADS_ENABLED=false`.

**Desligar.** `NEXT_PUBLIC_OPAPRECO_ADS_ENABLED=false` + rebuild tira slots, script,
folha e CSP. Sem build: "Pausar site" em `/admin/anuncios` no OpaPreço, ou
`FEATURE_OPAPRECO_ADS_SERVE=false` lá (todo pedido vira 204 e o slot colapsa).
`NEXT_PUBLIC_OPAPRECO_ADS_ENDPOINT` existe para um servidor local no loopback, porque o
OpaPreço responde 403 a qualquer origem fora de maquinanerd.com.br; qualquer valor que não
seja https volta ao padrão.

**Textos.** `/cookies`, `/politica-de-privacidade`, o aviso de consentimento e `/anuncie`
diziam AdSense e publicidade personalizada. Agora dizem o que é: anúncio escolhido pela
página, sem cookie, e o clique leva à Shopee, onde vale a política da loja.

**Testes.** `tests/unit/opapreco-ads.test.ts` (configuração, marcação do slot, CSP) e
`tests/unit/content-adapter.test.ts` (as posições). No navegador, `tests/e2e/opapreco.ts`
responde por `opapreco.com.br` em todos os specs: o script e a folha são cópias byte a byte
das publicadas em 31/10/2026 (`tests/e2e/fixtures/opapreco-ads/`) e `/v1/ads/serve`
responde 204 por padrão, o estado determinístico das capturas. `tests/e2e/opapreco.spec.ts`
liga anúncios com o formato real do contrato e confere posições, `data-op-estado`, links
da Shopee, aviso de afiliado, CLS, beacon de clique, o corpo do pedido e a navegação no
cliente.

**Revisão independente (31/10/2026).** O Codex CLI respondeu 401 (sem `codex login`); a
revisão foi feita por um agente separado, só leitura, sobre o diff. O que mudou por ela:
`img-src` com o CDN da Shopee (acima); o aceite do aviso de privacidade passou a conceder ao
GA4 só `analytics_storage`, com `ad_storage`, `ad_user_data` e `ad_personalization` sempre
negados, porque o aviso e a política não falam mais de publicidade; os textos de cookies e
privacidade listam o que o pedido de anúncio leva (endereço e título da página, editoria,
tags, número da matéria, tamanho da tela); o teste "sem cookie" planta um cookie na origem
do OpaPreço para poder falhar; e o gate de acessibilidade varre a matéria e a home com os
anúncios desenhados (axe sem violações em 390 e 1440 px).

O que ficou, com o motivo:

- **A folha do OpaPreço bloqueia a primeira pintura de toda página.** Foi pedido assim (no
  layout global) e é ela que reserva a altura no HTML do servidor; copiar as regras de
  reserva para o portal faria duas fontes da mesma medida. O risco: se `opapreco.com.br`
  travar sem recusar a conexão, a página espera a folha. Ela é servida pelo Cloudflare com
  `max-age=14400`, então o leitor recorrente já a tem em cache.
- **O slot sem oferta fecha depois de reservado, e o texto sobe.** É o desenho do script do
  OpaPreço (o colapso é estilo dele, que o portal não sobrescreve). Medido com a resposta
  204 instantânea: CLS 0,002–0,006 nas matérias padrão e overlay e 0,02 (390 px) / 0,05
  (1440 px) na de oferta, que não tem capa e põe o `article-top` acima da dobra. Com
  anúncio, CLS ≈ 0. Abaixo de 0,1 ("bom" no Core Web Vitals), acima da meta de 0,02 do guia
  do OpaPreço. Corrigir é do lado dele (não colapsar um slot já pintado na tela).
- **O pedido leva `page.url` com a query string** (`utm_*`, `fbclid`…), porque o script usa
  `location.href`. Também é do lado do OpaPreço (mandar só a canônica, ou origem + caminho).
- **Sem oferta no `sidebar`, a coluna da direita fica vazia no desktop.** Antes era a caixa
  cinza do AdSense no mesmo lugar; expandir a lista quando o slot colapsa moveria a lista
  na horizontal, um deslocamento maior que o vazio.

### 7.30 "Mais do Máquina Nerd" sem repetir a home, e anúncio nas colunas laterais (2026-10-31)

**A lista não repete o que já está na home.** Ela lia as nove matérias seguintes à abertura
(`listLatest` com `skip: 8`), e as seções do meio (Cinema, Games, Séries e TV, Quadrinhos,
Animes, Vídeos) mostram justamente as mais novas de cada editoria. Na produção de 31/10, a
manchete de Séries ("Dark Matter"), um destaque ("The Hunting Wives") e outras apareciam de
novo na lista; nas fixtures, as nove se repetiam. Agora a home lê uma janela de 9 + 26 depois
da abertura (26 é o máximo que as seções tomam: 6 + 4 + 4 + 4 + 3 + 5), pula o que já está na
página e fica com as nove primeiras que sobram (`feedSemRepetir`, `lib/content/pages.ts`). A
página 2 começa na matéria seguinte à última que a home leu (`feedLidas`), e por isso
`/page/{n}` chama `homeView()` (leituras em cache) para saber onde a home parou: nenhuma
matéria se repete entre a home e a página 2, e nenhuma some. A fronteira é aproximada:
`feedLidas` conta matérias já mapeadas e o `skip` conta linhas do Kal El (uma linha sem URL
pública a recua uma posição), as duas páginas revalidam em tempos diferentes (60 s e 120 s) e
uma seção que falhou ao carregar muda o que a home pulou. Por isso a página 2 também tira as
matérias que a lista da home mostra: o erro pode pular matérias por um minuto, nunca
repeti-las. Testes: `tests/unit/home-feed.test.ts` e "the home feed repeats no story shown
above it" em `tests/e2e/surfaces.spec.ts`.

**Anúncio no vão das colunas laterais.** Embaixo das quatro manchetes da coluna lateral da
abertura (home e editorias) e de "Últimas de Quadrinhos" sobrava um vão de ~260 px no
desktop, onde antes ficava o 300×250 do AdSense (§7.29 o tirou por falta de slot equivalente).
O `sidebar` não serve para isso: o OpaPreço escolhe a oferta pela URL canônica da página
mais o deslocamento do slot (`servir.ts`), então dois `sidebar` na mesma página mostrariam a
mesma oferta. O contrato v1.2.0 do OpaPreço, em preparo no repositório dele (branch
`claude/ads-slots-home-listagem-detalhe`, ainda não publicada em 31/10), cria slots fora do
artigo com faixa própria, e o portal usa três: `home-01` (lateral da abertura da home), `home-02` (lateral de
"Últimas de Quadrinhos") e `listing-01` (lateral da abertura das editorias, com
`section=<slug>`). O componente é `AnuncioDaLateral` (`components/Opening.tsx`): só aparece a
partir de 1024 px, com `mt-24` que some quando o slot colapsa (`.mn-op`).

**No ar em 03/11/2026: o contrato v1.3.0 do OpaPreço.** O v1.2.0 foi publicado em 03/11 (PR #144 de
lá) e, em vez de fechar as três chaves, passou a reservá-las. O OpaPreço não tinha como saber do
card: `home-*` e `listing-*` são grade na Cinerie. Numa coluna estreita, o script reservava 682 px
e desenhava o esqueleto da grade, muito mais alto que isso, antes de colapsar. Os ~40 px e ~136 px
previstos em 31/10 estavam errados, porque contavam um card de ~330 px e a reserva de 372 px da
folha. Medido em 03/11, o `sidebar` tem 438 px na coluna de 292 px (1440) e 470 px na de 188 px
(1024).

O cadastro foi por migração (0035 do OpaPreço), com `product_card_v1`, o card do `sidebar`, só no
site `maquina-nerd`. O slot passou a dizer ao script o que a chave não diz. `template` escolhe a
reserva e o esqueleto do card. `viewports="desktop"` faz o script colapsar sem pedir abaixo de
1024 px, onde o portal esconde o invólucro, e é declarado no HTML porque o script pode rodar antes
de o CSS valer. `--op-reserva` (`.mn-op-lateral`, `app/globals.css`) diz quanto reservar. O
`?v=1.3` no endereço do script e da folha faz as páginas novas carregarem o arquivo que entende
isso, sem esperar o cache de 1 h do Cloudflare e de 4 h do navegador. O valor novo só vale se ninguém
pedir esse endereço antes de o OpaPreço estar no ar: um teste de acessibilidade sem o stub baixou
`?v=1.3.0` às 15:37, antes do fim do deploy, e o Cloudflare guardou o arquivo antigo nele. Por isso o
valor publicado é `?v=1.3`, e o teste agora passa pelo stub.

**Por que a reserva não é a altura do card.** O card é mais alto que o vão embaixo da lista (~265 px
em 1440, ~76 px em 1024), então, com anúncio, a abertura cresce: 173 px em 1440 e 396 px em 1024. É
isso que move a página, e só conta como deslocamento o que está na tela. Reservar o card inteiro zera
o caso com anúncio, mas um 204 puxa a página de volta os 396 px: em 1024×900, a conta dá CLS ~0,04.
Não reservar nada troca os dois casos de lugar. Por isso a reserva fica entre os dois: 200 px até
1279, 300 px até 1439 e 350 px daí em diante. Isso basta para tirar da tela o que vem depois da
abertura antes de o anúncio chegar, e é pouco para um 204 mover muito. O valor depende da altura da
janela: em 1024×1366 (iPad Pro em pé), a seguinte aparece inteira na tela e o CLS passa de 0,02.

**Medido em produção em 03/11/2026**, depois do deploy (portal `c7072bc`, OpaPreço `d96e284`).
Chromium pelo Playwright, sem clique, com o beacon de impressão respondido localmente, para a medição
não contar impressão. "Com anúncio" usa as respostas reais do OpaPreço; "sem oferta" responde 204 a
`/v1/ads/serve` no navegador, com o portal, o script e a folha reais. `/games` deu os mesmos números de
`/cinema`. Em todas as janelas de desktop, os slots ficaram em `pronto` com o card, e nenhuma oferta se
repetiu, contando o `sidebar`.

| Janela    | Home, com anúncio | Home, sem oferta | `/cinema`, com anúncio | `/cinema`, sem oferta |
| --------- | ----------------- | ---------------- | ---------------------- | --------------------- |
| 1920×1080 | 0,0021            | 0,0029           | 0,0005                 | 0,0017                |
| 1440×1000 | 0,0009            | 0,0052           | 0,0000                 | 0,0019                |
| 1440×900  | 0,0000            | 0,0013           | 0,0000                 | 0,0010                |
| 1366×768  | 0,0000            | 0,0010           | 0,0000                 | 0,0006                |
| 1280×800  | 0,0000            | 0,0011           | 0,0000                 | 0,0008                |
| 1024×900  | 0,0000            | 0,0091           | 0,0000                 | 0,0025                |
| 1024×768  | 0,0000            | 0,0008           | 0,0000                 | 0,0004                |
| 1024×1366 | **0,0581**        | **0,0314**       | **0,0486**             | **0,0272**            |

Em 1023×800, 768×1024 e 390×844, na home, em `/cinema` e em `/games`: nenhum pedido a
`/v1/ads/serve` (nem o do `sidebar`), slot em `colapsado`, invólucro escondido, CLS 0. Matéria, em 1440
e 390: três slots, todos em `pronto`, sem repetição, CLS 0. Na Cinerie, em 1440 e 390, as três grades
da página inicial ficam em `pronto`, com altura e CLS iguais com o script antigo e o novo.

**Consequências que ficam.** Com anúncio, a coluna lateral é mais alta que a manchete e os cards, e
sobra um vão embaixo dos cards da esquerda: na abertura, 173 px em 1440, 281 px em 1280 e 396 px em
1024; ao lado de "Últimas de Quadrinhos", 243, 351 e 466 px. É o card pedido numa coluna estreita, de
438 a 472 px. Esticar os cards da esquerda fecharia o vão, mas move a manchete quando o anúncio chega ou
falta, e o CLS passa de 0,02. Só um formato mais baixo resolve. Sem oferta, a coluna fica como antes, com o vão à
direita. Se o script falhar e a folha carregar, a reserva fica vazia, como em todo slot do portal. O
`sidebar` das editorias agora leva a mesma `section` do `listing-01`: o OpaPreço calcula o ranking
da página uma vez para todos os slots, com o contexto de quem pede primeiro.

**Revisão (2026-10-31).** O Codex CLI recusou todos os modelos com o login atual (conta
ChatGPT: "not supported when using Codex with a ChatGPT account"). A revisão foi feita por um
agente separado, só leitura, sobre os dois diffs. Dela vieram a proteção da página 2 contra
repetição, o invólucro de "Últimas de Quadrinhos" só com a lista (vazio, somava um espaço no
celular), o comentário sobre 761–1023 px, os testes mais fortes e a condição acima.

**Revisão (2026-11-03).** O Codex CLI continua recusando os modelos com esse login, então a revisão
foi de novo por um agente separado, só leitura, sobre os dois diffs. Dela vieram as três chaves no
seed do OpaPreço (a suíte apaga o banco, e os testes novos falhariam), a regra de que a trava contra
oferta repetida ignora slot vencido e tenta de novo em 60 s, e a medição em mais tamanhos de janela.

### 7.31 A faixa de Animes sai da home; Animes fica no menu (2026-11-13)

**Decisão do dono.** A home não mostra mais a faixa "Animes | Especiais", que o protótipo
(`Máquina Nerd Template.dc.html`) põe entre "Notícias de Séries e TV" e "Vídeo em destaque".
Animes continua no menu do cabeçalho e no menu da gaveta, na mesma posição, e `/animes`
continua no ar como qualquer editoria. É um desvio intencional do protótipo, só na home.

**O que mudou.** A seção saiu de `app/page.tsx`, e `homeView()` (`lib/content/pages.ts`) não lê
mais a editoria nem reserva as três matérias dela. Sem a reserva, uma matéria de anime entra na
abertura ou em "Mais do Máquina Nerd" como qualquer outra: tirar só o bloco do JSX esconderia três
matérias novas de anime da home inteira, porque a lista pula o que as seções acima já tomaram.
A janela da lista caiu de 9 + 26 para 9 + 23, o máximo que as seções restantes tomam
(6 + 4 + 4 + 4 + 5).

**Testes.** `tests/unit/home-feed.test.ts` deixa de contar Animes entre o que está acima da lista;
`tests/e2e/surfaces.spec.ts` tira "animes | especiais" da ordem da home e ganha "has no Animes band,
while the menu still leads to /animes", que confere a ausência da faixa e o link do menu (cabeçalho
no desktop, gaveta no celular).

### 7.32 Ficha da obra vinda da Cinerie na matéria (2026-11-18)

**Pedido do dono.** O Máquina Nerd passa a usar o banco da Cinerie — imagens, conteúdo e
trailers — para construir as notícias sobre filme e série. Três peças, uma em cada repositório,
todas pelo mesmo contrato (`cinerie-editorial-context-v1`):

1. **Cinerie** (`maquinanerd/screena`): a rota interna `POST /api/internal/editorial-context`
   (o "Cinerie Context Service" do ADR 0015 §3.2, até então só desenhado). Entrega, por obra,
   sinopse, data, duração, gêneros, direção, elenco, backdrop, cenas, pôster, trailer do YouTube e
   onde assistir no Brasil, pelos **mesmos portões de licença da página pública da Cinerie**.
   Chave própria (`CINERIE_EDITORIAL_CONTEXT_API_KEYS`, escopo `catalog_context`).
2. **MN-Prime**: lê o título da obra nas manchetes das fontes (entre aspas, ou `Título (ano)`),
   pede a ficha antes da redação e a põe no prompt como dados verificados; na entrega ao Kal El
   usa o backdrop como capa de reserva, uma cena no corpo sem imagem e o trailer no corpo sem vídeo
   (crédito `TMDB`), e grava a obra em `provenance.sources[provider = cinerie]` e num nó `source`
   de kind `cinerie`.
3. **Portal** (este repositório): `materiaView` lê a obra da matéria
   (`packages/content/src/cinerie/refs.ts`), pede a ficha à Cinerie
   (`packages/content/src/cinerie/client.ts`) e mostra `FichaCinerie` depois do texto, antes das
   notas finais, nos layouts padrão e overlay. A oferta (layout `offer`) não tem ficha.

**Kal El sem mudança.** O campo que guarda a obra já existia: `provenance.sources[]` (registro de
máquina, devolvido no detalhe) e o nó `source {label, url, kind}` (link visível). Os dois aceitam
texto livre, e o mapper do portal lê os dois — o nó também deixa um editor ligar uma obra à mão no
editor do Kal El, colando o link da ficha com o tipo `cinerie`.

**Por que a ficha é ao vivo, e não copiada para o Kal El.** "Onde assistir" muda com o tempo; uma
cópia na matéria ficaria errada em semanas. A ficha é lida no render com cache de dados de uma hora
(`next: { tags: ['cinerie:titles'], revalidate: 3600 }`, a janela que `REVALIDATE.cinerie` já
reservava). O Next 15.5 põe os **cabeçalhos** na chave do cache de dados (`incremental-cache`
`generateCacheKey` só tira `traceparent`/`tracestate`), então o `x-correlation-id` da ficha é
derivado do corpo, nunca aleatório — com um id novo por chamada, toda renderização seria um erro
de cache. Travado por teste (duas chamadas iguais, cabeçalhos idênticos).

**Módulo opcional, como docs/02 manda.** Sem `CINERIE_INTERNAL_URL` e `CINERIE_SERVICE_TOKEN`, não
há chamada nem ficha. As duas são lidas cruas no esquema de ambiente e validadas pelo cliente da
ficha (`cinerieServiceFrom`): uma URL malformada, só uma das duas, ou `http` fora de localhost em
produção desligam a ficha com um aviso `cinerie.config.ignored` — nunca o `serverEnv()` do site
inteiro. Erro, prazo estourado (3,5 s, com o `withDeadline` do transporte do Kal El: uma chamada travada não pode prender a regeneração ISR da matéria)
ou resposta fora do contrato: `optional()` registra e a matéria segue 200, sem a ficha.

**Licença no portal.** Só entra mídia `approved` e `allowedForEditorial = true`, a regra do contrato.
O pôster é servido por `next/image` de `image.tmdb.org/t/p/w780/**` — um host e o único tamanho
que a Cinerie entrega, fixos em `next.config.ts`, não um proxy aberto; o CSP não muda, porque a imagem sai de `/_next/image`. O
crédito "Dados: Cinerie · Imagem: TMDB" e o da fonte das ofertas (JustWatch) vão no rodapé da ficha.
Plataformas abrem em nova aba com `nofollow noopener noreferrer`; "Ver na Cinerie" abre na mesma
aba, com referrer, porque a Cinerie é do mesmo grupo.

**Design.** A ficha não é uma das sete superfícies aprovadas: é um módulo dentro da matéria, feito
só com tokens (borda `line`, escala de texto, a moldura da caixa de produto), neutro — a cor da
editoria continua sendo a do texto. Pôster 2:3 reservado (sem CLS); sem pôster, não ocupa espaço.
O trailer usa o `VideoFacade` (clique para carregar, `youtube-nocookie`) e some quando o texto já
incorpora o mesmo vídeo. Conferido com uma Cinerie falsa local em 390, 768, 1024 e 1440 px, sem
rolagem horizontal (`artifacts/visual/cinerie-ficha/`).

**Testes.** `tests/unit/cinerie-ficha.test.ts`: leitura da obra (provenance e nó `source`, teto
de 3, endereço que não é da Cinerie recusado), mapeamento (mídia não aprovada e host fora da lista
caem), cliente (POST por id com a tag de cache; desligado sem configuração; erro e contrato violado
lançam para o `optional()`), e a ficha da tela (rótulos, grupos de oferta, trailer não repetido).

**Operação.** Em produção, no recurso do portal no Coolify: `CINERIE_INTERNAL_URL=https://cinerie.com`
e `CINERIE_SERVICE_TOKEN` = a chave **do portal** dentro de `CINERIE_EDITORIAL_CONTEXT_API_KEYS` na
Cinerie (o MN-Prime tem a dele: o teto da rota é por chave). São de runtime; um redeploy as aplica.

**Achado de passagem (fora deste PR).** O transporte do Kal El (`kalel/transport.ts`) manda um
`x-correlation-id` aleatório em toda leitura com `next.tags`, o que, pela mesma regra do Next,
torna cada leitura do Kal El um erro de cache de dados. Mudar isso muda o comportamento de cache do
site inteiro e fica para uma tarefa própria, com medição — feita em §7.33.

### 7.33 As leituras do Kal El passam a acertar o cache de dados (2026-11-18)

**Defeito.** O transporte (`packages/content/src/kalel/transport.ts`) mandava
`x-correlation-id: randomUUID()` em toda leitura, inclusive nas que pedem cache
(`next: { tags, revalidate }`). O Next 15.5.4 monta a chave do cache de dados com a URL **e os
cabeçalhos** (`generateCacheKey` em `next/dist/server/lib/incremental-cache/index.js` só tira
`traceparent` e `tracestate`). Com um id novo por chamada, nenhuma leitura do Kal El jamais
acertou o cache: toda renderização e toda regeneração ISR relia tudo do CMS, e cada leitura
gravava mais uma entrada no LRU de 256 MB que as páginas dividem com os fetches
(`next-cache-handler.mjs`). Nem dentro de uma mesma renderização havia reaproveitamento: a
deduplicação de fetch do Next fica desligada porque o transporte passa um `signal`, então o que
podia unir a leitura de `generateMetadata` e a da página era o cache de dados — e no build cada
matéria era lida duas vezes. É a explicação mais provável para a proporção de 28/09 (RUNBOOK
§4.5.3: 1.388 arquivos de fetch contra 114 de página nos dois primeiros minutos, perto de 1.100
arquivos por minuto), que não dá para reconferir em produção, porque o cache agora vive só em
memória.

**Correção.** `readCorrelationId`: numa leitura com cache, o id é `kalel-` + 16 hex do sha256 de
`GET <URL completa>` — o mesmo pedido, o mesmo id, a mesma chave. Numa leitura `no-store` (busca,
preview, a matéria lida por `relationsFor`), que nunca chega ao cache, continua um id por chamada
(ou o que a rota passar). Um id passado pelo chamador numa leitura com cache é ignorado: ele
dividiria o cache de novo. O Kal El não usa esse cabeçalho — gera o próprio id de pedido
(`genReqId: () => requestId()` em `apps/api/src/app.ts` do repositório `kal-el`) —, então o único
leitor do id é o log do portal, e nele o mesmo endereço ter o mesmo id ainda liga
`kalel.read.error` e `discovery.degraded` à leitura que falhou. É a mesma regra que a ficha da
Cinerie já seguia (§7.32, id derivado do corpo).

**Medição.** O Kal El falso (`tests/fake-kalel`) com um contador de pedidos, o portal em
`CONTENT_SOURCE=kalel` apontado para ele (`pnpm build` e `next start`, ambiente igual ao de
`playwright.kalel.config.ts`), e as mesmas visitas nas duas versões. Antes: `ef84ea9`. Depois:
`25306cb` com este PR (o PR #34, da ficha, entrou no meio; ele não lê o Kal El, e na mesma base
`ef84ea9` o build com a correção fez 319 leituras).

| Leituras ao Kal El                                    | Antes | Depois |
| ----------------------------------------------------- | ----: | -----: |
| `pnpm build` inteiro                                  | 1.507 |    321 |
| `/legado/<slug>`, 1ª visita (rota `force-dynamic`)    |     6 |      6 |
| o mesmo `/legado/<slug>`, 2ª visita                   |     6 |      0 |
| 5 matérias fora do pré-render, em sequência           |   151 |     52 |
| webhook `article.updated` + matéria e home, 1ª rodada |    86 |     20 |
| o mesmo, 2ª rodada (mesmas tags revalidadas de novo)  |    86 |      5 |
| home depois de vencida a janela de 60 s (regeneração) |    47 |      2 |

No build, `categories` caiu de 267 leituras para 4 (uma por processo de build); `authors`,
`entities` e `media`, de 195 para 4, 4 e 78.

**O que passa a valer.** Antes, a única janela que contava era a da página: cada regeneração
relia tudo. Agora contam também as janelas de cada leitura (`REVALIDATE`) e as tags do webhook.

- **Webhook.** Conferido nas duas rodadas da medição: depois da entrega, a primeira visita à
  matéria e à home já traz o título novo (`x-nextjs-cache: MISS`, renderização bloqueante). Uma
  tag revalidada faz a entrada de fetch dela voltar vazia (não velha) e a página com a tag
  renderizar de novo. A segunda rodada importa por um detalhe do Next 15.5.4: o
  `revalidateTag` do cache em arquivo só grava a **primeira** data de cada tag
  (`if (!tagsManifest.has(tag))` em `file-system-cache.js`); quem atualiza a data nas entregas
  seguintes é o `expireTags` do handler padrão de `use cache`, chamado pelo mesmo
  `revalidateTags` e escrevendo no mesmo manifesto. O `next start` só liga esses handlers porque
  `experimental.cacheHandlers` tem valor por padrão (`loadCustomCacheHandlers` em
  `next-server.js`). `tests/unit/next-cache-handler.test.ts` ("revalidating the same tag again")
  fixa as duas coisas: que o padrão existe e que o `next.config.ts` não o tira, e que, com o
  handler padrão, a segunda entrega invalida o que foi guardado depois da primeira — sem ele, o
  teste falha.
- **Janelas.** Numa regeneração ISR, uma leitura vencida é refeita antes de a página ser gravada
  (`patch-fetch.js`: "when stale and is revalidating we wait for fresh data"), então nenhuma
  página regenera com dado vencido. Mas uma leitura ainda dentro da janela, gravada pela
  renderização de outra página, é reaproveitada: o pior caso de uma mudança **sem webhook** fica
  perto da soma das duas janelas — cerca de 2 min na home (60 + 60 s) em vez de 1 min. Em rota
  `force-dynamic` (`/legado`) e em rota de API (o webhook), a leitura vencida ainda é servida uma
  vez e renovada em segundo plano, sem o `signal` do pedido: o `withDeadline` continua limitando
  quem lê, e o pedido renovado fica só com os prazos do undici. O que não tem webhook:
  despublicação (o Kal El não manda evento), renomear editoria, autor ou entidade (1 h,
  `REVALIDATE.taxonomy`), metadados de mídia (1 h), redirecionamentos (5 min). Uma troca de slug
  deixa o endereço antigo resolvendo a matéria por até cerca de 10 min: a busca pelo slug antigo
  pode ter sido guardada pouco antes da troca (5 min), e a página regenerada com ela fica mais uma
  janela de página (5 min).
- **Taxonomia nova.** A lista de editorias e autores vem do cache por até uma hora. Uma matéria
  que credite um autor criado depois disso sairia sem a assinatura por até uma hora — a medição
  reproduziu isso com a correção do transporte sozinha. Por isso `relationsFor` (que lê a matéria
  sem cache e as listas pelo cache, como as páginas as veem) marca `staleTaxonomy` quando a
  matéria cita editoria ou autor que a lista em cache não conhece, e o webhook então revalida
  também a tag `taxonomy`. Medido: autor novo creditado numa matéria publicada, entrega
  `article.updated`, e a primeira visita já mostra o nome. Só nesse caso: toda página lê as
  editorias, então purgar a taxonomia em toda entrega marcaria o site inteiro como velho. Quando
  `relationsFor` falha, o webhook purga todas as editorias, mas não a taxonomia: o CMS está falhando
  naquela hora, e purgar a taxonomia tiraria a cópia velha de todas as páginas — tag, autor e
  ofertas incluídas —, que passariam a renderizar contra o CMS em falha. O preço é raro e
  limitado: uma editoria ou autor criados junto com essa matéria esperam a hora da taxonomia.
  Entidades ficam de fora de propósito: só alimentam o rótulo comercial da oferta, que tem texto
  genérico de reserva, e uma entidade nova (ou a lista de entidades fora do ar) purgaria o site
  inteiro a cada entrega. Tags lidas por id não precisam disso — um id novo é uma URL nova. A
  busca de tag por **slug** (arquivo `/tag/<slug>`, filtros de assunto, `/legado`) guarda também
  a resposta vazia de um slug pedido antes de a tag existir; ela usa `REVALIDATE.tag` (5 min), não
  a hora da taxonomia, para que `/tag/novo` não responda 404 por uma hora.
- **Resposta ruim em cache.** O Next guarda qualquer 200 antes de o transporte ler o corpo. Antes
  isso não importava, porque a entrada nunca era lida de volta; agora, uma resposta fora do
  contrato — ou uma página HTML de proxy servida com 200 — voltaria a cada leitura durante a
  janela inteira, mesmo com o CMS já corrigido (a lista de editorias quebrada derrubaria o site
  por uma hora, e só um reinício limparia). Por isso, quando uma leitura com cache recebe um 200
  cujo corpo é recusado (fora do contrato, ou que não é JSON), ela tenta de novo na hora, sem
  espera, sob uma chave própria (`retryCorrelationId`: o id + o minuto). Só nesse caso: um 5xx ou
  um 429 nunca é guardado, e a nova tentativa deles continua na chave da leitura, onde a resposta
  boa serve o próximo leitor. Enquanto o CMS continuar errado, cada endereço é pedido no máximo uma
  vez por minuto e o alerta `kalel.contract.violation` continua saindo. Corrigido o CMS, o site
  volta em até um minuto, mas a entrada ruim fica até a janela dela vencer (até 1 h na taxonomia),
  e cada leitura daquele endereço paga um pedido a mais nesse tempo; o aviso
  `kalel.read.cached-unusable` (nível `warn`, não alerta) mostra isso. Quem não quiser esperar
  reinicia o contêiner, que zera o cache. Leitura `no-store` e sonda com `retry: false` seguem sem
  nova tentativa.
- **Cota do Kal El.** O CMS aceita 600 pedidos por minuto por token. Uma matéria fora do
  pré-render custava cerca de 30 leituras (151 em 5); com 20 renderizações por minuto — um
  robô de busca passando pelo acervo — a cota acabava. Agora as mesmas 5 custaram 52, cerca de
  10 cada: o que é só daquela matéria (ela, suas tags e mídias, as listas relacionadas).
- **Memória.** O LRU deixa de encher de entradas de uso único, que empurravam para fora as
  páginas renderizadas sob demanda. Não medido em produção.

**Revisão.** O Codex CLI segue recusando todo modelo com a conta ChatGPT (`model_not_found`, como
em 31/10); a revisão independente foi de um subagente só leitura, em duas rodadas. Da primeira
vieram a nova tentativa com chave própria, a saída das entidades, a janela da busca por slug, o
teste da segunda entrega e as correções deste texto; da segunda, a chave própria só para o 200
recusado, a nova tentativa sem espera e o aviso dela, a conferência de que o `next start` liga os
handlers, e a decisão de não purgar a taxonomia quando `relationsFor` falha (a primeira rodada
pedia o contrário; a segunda mostrou o custo). Ficaram registrados aqui, sem mudança de código, a
troca de slug (até cerca de 10 min) e a renovação em segundo plano sem `signal` nas rotas
dinâmicas. A segunda rodada terminou sem achado de severidade alta ou média.

**Testes.** `tests/unit/kalel-cache-key.test.ts`: leituras iguais saem com cabeçalhos idênticos
e caem na mesma chave calculada pela própria `generateCacheKey` do Next (e o mesmo pedido com um
id aleatório cai em outra, que é o que dá sentido à asserção); query diferente, id diferente; um
id do chamador não divide o cache; `no-store` mantém um id por chamada; violação de contrato e
200 que não é JSON são tentados de novo na hora sob outra chave, com aviso, e só a resposta final
vira alerta; um 5xx é tentado de novo na mesma chave; `no-store` e `retry: false` não repetem;
`relationsFor` marca a taxonomia velha para autor e editoria desconhecidos, ignora entidades, e lê
as listas pelo cache (com tag e janela) e a matéria sem cache. `tests/unit/next-cache-handler.test.ts`:
o `next start` liga os handlers padrão e o projeto não os tira; a segunda entrega da mesma tag
invalida o que foi guardado depois da primeira. `tests/integration/revalidate-taxonomy.test.ts`:
o webhook revalida `taxonomy` quando `staleTaxonomy` vem marcado, e não no caso comum nem quando
`relationsFor` falha (aí, todas as editorias).

**Deploy.** Nenhuma variável nova. O cache é em memória, então o contêiner novo nasce frio como
sempre. Depois do deploy, conferir: uma publicação do MN-Prime aparece na home na primeira visita
seguinte; os logs `kalel.read.*` não sobem; uma matéria do acervo abre normalmente.

### 7.34 Favicon, perfis da publicação, `/page/N` e editoria vazia fora do índice, e a matéria com o próprio cache (2026-12-17)

Correções de código da avaliação de SEO de 14/12 (`docs/migration/SEO-AVALIACAO-2026-12-14.md`).

**Favicon.** `baseMetadata` declarava `/favicon.ico` e `/brand/apple-touch-icon.png`, e nenhum dos
dois existia: o Google mostrava um globo ao lado de cada resultado e o Google Notícias, que usa o
favicon como logo do veículo, não tinha logo. Os arquivos seguem o "Favicon / avatar" do design
system (quadrado branco, "M" vermelho `#B00710`), desenhado com a Montserrat do repositório no peso
Black: `public/favicon.ico` (16, 32 e 48 px), `public/brand/icon-192.png` (o Google recomenda mais
de 48 px) e `public/brand/apple-touch-icon.png` (180 px, opaco). `tests/unit/site-identity.test.ts`
confere que todo ícone declarado existe e tem o tamanho que declara.

**Perfis.** `instagram.com/maquinanerd` não existe; o perfil é `maquina.nerd`, o que o canal do
YouTube indica. `facebook.com/maquinanerd` responde "conteúdo indisponível" e nenhuma outra página
foi encontrada, então o Facebook sai de `SOCIAL_LINKS` (rodapé, JSON-LD e a nota do fim da matéria,
que passa a mandar comentar no Instagram). O Cinerie sai do `sameAs`: é outro site da mesma rede, e
`sameAs` afirma que é a mesma entidade. O link do rodapé para o Cinerie fica. Se o dono indicar uma
página do Facebook ativa, ela volta como uma linha em `SOCIAL_LINKS`.

**`/page/N`.** Passa a `noindex, follow`. As páginas numeradas (as da home e as das editorias
juntas) tiveram 748 impressões e nenhum clique em 90 dias, e o Google Notícias exibia "página 5148"
como notícia. As das editorias continuavam indexáveis, por serem o arquivo de cada editoria; a §7.35
mudou isso em 22/12.

**Editoria vazia.** Uma editoria sem nenhuma matéria fica `noindex, follow` e sai de
`sitemap/categories.xml` (`editoriaHasArticles`); em dezembro, `/videos` estava indexada e enviada
vazia. Volta às duas coisas com a primeira matéria. Se a consulta falha, a editoria fica no sitemap,
como antes, e o arquivo é guardado por só um minuto. O menu não muda: tirar editorias paradas do
menu é decisão do dono.

**Cache da matéria.** A matéria lia a "próxima matéria" com `listLatest` (etiqueta `home`, 60 s) e
as relacionadas com `listCategory` (etiqueta `category:<editoria>`, 120 s). O webhook de publicação
limpa as duas etiquetas, então cada matéria nova invalidava todas as matérias da editoria, e a
janela da home virava a da matéria: `s-maxage=60` na Cloudflare, com 0,9 a 3,8 s de resposta quando
vencida (medido em 14/12). As listas que a matéria carrega passam a ser lidas com `cache: 'story'`
(`ListWindow`): sem etiqueta de listagem e com a janela da matéria (`REVALIDATE.article`, 300 s).
Medido no Kal El falso com `next start`: a matéria responde `s-maxage=300`; home (60 s) e editoria
(120 s) não mudam.

O custo, aceito: as listas e a página vencem cada uma no seu tempo, então uma matéria nova (ou uma
retirada do ar) chega às relacionadas das outras em até duas janelas, cerca de dez minutos, em vez
de na publicação seguinte. Uma correção na própria matéria continua limpando a página na hora
(etiquetas `article:*`), mas a cópia da Cloudflare dura até 300 s, contra 60 s antes; 300 s era a
janela que a rota da matéria já declarava. O Kal El não avisa quando uma matéria sai do ar (só
`published`, `scheduled` e `updated`), o que já valia antes.

O sitemap de categorias sonda só editorias (outra categoria do CMS é 404 em `/{slug}`), cinco de
cada vez, e marca o arquivo como degradado só quando o CMS falha, com o log
`sitemap.probe-failed`. O webhook marca o arquivo como velho a cada publicação
(`markCategoriesStale`), para a primeira matéria de uma editoria vazia não esperar a hora do
arquivo.

**Deploy.** Nenhuma variável nova. Depois do deploy: limpar na Cloudflare `/favicon.ico` e os dois
PNGs, se a resposta 404 estiver guardada; pedir no Search Console nova leitura da home; conferir o
`cache-control` de uma matéria.

### 7.35 As páginas numeradas das editorias também saem do índice (2026-12-22)

A §7.34 tirou do índice `/page/N` e manteve `/{editoria}/page/N`. Nas buscas de 22/12, as que ficaram
ocupavam lugar de matéria do mesmo jeito: na aba Notícias, "Cinema — notícias — página 2323" e "Séries
e TV — notícias — página 1838" estavam entre os dez primeiros resultados do site, e a primeira também
no Google Notícias. O prejuízo medido é pequeno: de 22/09 a 21/12, cerca de 86 impressões e nenhum
clique na busca. O motivo da mudança é o lugar que elas tomam, não o tráfego.

`editoriaMetadata` passa a devolver `noindex, follow` da página 2 em diante. A primeira página de cada
editoria continua indexável, e todas mantêm a canônica própria: a página 2 é outra lista, não uma cópia
da 1. A regra fica igual na home, nas editorias e nas tags. `/autor/{slug}?page=N` e `/ofertas?page=N`
continuam indexáveis: não apareceram nas buscas e ficaram fora desta mudança.

O acervo não depende dessas páginas para ser encontrado: os dez sitemaps de matérias listam 46.920
endereços (contados em 22/12). Isso importa porque o Google pode deixar de seguir, com o tempo, os links
de uma página `noindex`. O `robots.txt` não bloqueia `/page/`, e não deve: bloqueada, a página não é
relida e o `noindex` nunca é visto.

As que já estão no índice saem quando o Google as reler, sem data. Nenhuma variável nova, nenhuma
limpeza de cache: a página numerada fica guardada por 120 s.

### 7.36 Falha passageira do Kal El não tira mais uma editoria do índice (2026-12-22)

`editoriaMetadata` tinha um `catch` sem condição: qualquer erro do CMS virava o título "Editoria não
encontrada" com `noindex`. Os metadados e o corpo da página liam o CMS cada um por si, então a leitura
dos metadados podia falhar e a do corpo passar. A página saía inteira, com 200, e ficava guardada por
120 s com o `noindex`, mesmo com o CMS já de volta. Achado na revisão da §7.35; não foi visto em
produção.

Reproduzido com `next start` e o Kal El falso atrás de um intermediário que responde 503 por 200 ms
logo depois do webhook de publicação, que limpa a página da editoria. Em 40 vezes, `/cinema`:

| Resposta                                 | Antes | Depois |
| ---------------------------------------- | ----- | ------ |
| 200 com `noindex`, guardada em cache     | 7     | 0      |
| 200 correta                              | 9     | 14     |
| 500, sem cache; a visita seguinte dá 200 | 24    | 26     |

Três mudanças:

- só `not_found` vira "Editoria não encontrada"; o resto é relançado, como `loadEditoria` já fazia;
- metadados e corpo dividem uma leitura por renderização (`cache()` do React), para que um não falhe
  sem o outro. Sem isso, relançar o erro trocaria os `noindex` por mais respostas 500;
- `listCategory` lê um 404 de coleção (`/categories`, `/articles`, `/authors`, `/tags`, `/media`) como
  CMS indisponível. "Não existe" só vale quando a lista de editorias chega e a editoria não está nela.

Com o CMS fora na hora da atualização por tempo, a cópia boa continua no ar e a página se atualiza
sozinha quando ele volta (conferido com 28 leituras recusadas). Depois de uma publicação não há cópia
boa: o webhook a apagou, e a falha é um 500 que não fica guardado. Já era assim quando o corpo falhava,
e para o índice um 500 passageiro é melhor que um `noindex`: o Google volta depois, em vez de tirar a
página.

O `next build` já falhava se o corpo de uma editoria falhasse. Metadados e corpo dependem agora da
mesma leitura: se ela falhar, o build falha, em vez de publicar a editoria com `noindex`.

**Fora desta mudança.** `/{editoria}/{slug}` e `/ofertas/{slug}` têm o mesmo `catch`. Na mesma medida, a
matéria ficou guardada como "Matéria não encontrada", `noindex, nofollow`, em 11 de 40 vezes, por 300 s.
A correção ali precisa também tratar o 404 de coleção em `getArticleBySlug`, que hoje vira `null`. Feita
na §7.37.

### 7.37 Falha passageira do Kal El não tira mais uma matéria ou oferta do índice (2026-12-22)

O defeito da §7.36 nas matérias e nas ofertas: `generateMetadata` trocava qualquer erro do CMS por
"Matéria não encontrada", `noindex, nofollow`. Na matéria a resposta ficava guardada por 300 s, e o risco
era maior logo depois de uma publicação, quando o webhook apaga a cópia boa. Não foi visto em
produção.

Mesma medida da §7.36: `next start`, Kal El falso, intermediário que falha por 200 ms logo depois do
webhook.

| Página e falha                | Resposta                             | Antes    | Depois   |
| ----------------------------- | ------------------------------------ | -------- | -------- |
| Matéria, 503                  | "não encontrada", guardada por 300 s | 7 de 40  | 0 de 40  |
|                               | correta                              | 25 de 40 | 28 de 40 |
|                               | 500, sem cache                       | 8 de 40  | 12 de 40 |
| Oferta, 503                   | "não encontrada", só naquela visita  | 11 de 40 | 0 de 40  |
|                               | correta                              | 15 de 40 | 25 de 40 |
|                               | 500, sem cache                       | 14 de 40 | 15 de 40 |
| Matéria, 404 do intermediário | 404 guardado por 300 s               | 1 de 10  | 0 de 25  |

Quatro mudanças:

- matéria e oferta leem por `readStory` (`lib/story.ts`), uma leitura por renderização, dividida entre os
  metadados e o corpo;
- o `catch` dos metadados saiu: só a matéria que o CMS diz não existir é "não encontrada";
- `getArticleBySlug` lê um 404 de coleção (`/articles`, `/categories`, `/authors`, `/tags`, `/media`) como
  CMS indisponível, como `listCategory`;
- um 404 em `/articles/{id}` só apaga a matéria quando traz o erro do próprio Kal El
  (`{ "error": { "code": "NOT_FOUND" … } }`). O Traefik responde `404 page not found`, em texto, quando não
  há contêiner para o endereço, e a leitura por id pode cair ali sozinha: o aviso ao IndexNow, feito logo
  depois do webhook, deixa a lista por slug já em cache. Esse 404 agora sai no log como `kalel.read.error`.

Com a cópia guardada vencida e o CMS fora (20 leituras recusadas), cinco matérias continuaram no ar e no
índice, e seguiram certas depois da volta dele.

**Fora desta mudança.**

- `/ofertas/{slug}` não tem `generateStaticParams` (ganhou na §7.39), então o `revalidate = 300` da página não vale: ela é
  montada a cada visita, com `Cache-Control: private, no-store`. Por isso o `noindex` dela não ficava
  guardado. As leituras do CMS continuam em cache.
- `/autor/{slug}` e `/tag/{slug}` têm um `catch` parecido nos metadados (corrigido na §7.38). Também são montadas a cada visita,
  e o erro vale só para aquela resposta.
- Uma matéria em editoria que o cache de categorias ainda não conhece fica sem endereço e responde 404 por
  até 300 s. Só acontece com editoria recém-criada e com o webhook falhando ao ler as relações da matéria
  (§7.33).

### 7.38 Falha passageira do Kal El não apaga mais tag, autor, endereço antigo, sitemap nem feed (2026-12-22)

O resto do defeito das §7.36 e §7.37, nos lugares em que uma falha curta do CMS ainda virava uma
resposta definitiva. Mesma medida: `next start`, Kal El falso, intermediário que falha logo depois do
webhook — 200 ms nas páginas, 900 ms nos arquivos.

| Página e falha                         | Resposta                                             | Antes    | Depois   |
| -------------------------------------- | ---------------------------------------------------- | -------- | -------- |
| Tag, 503                               | "não encontrada", 200 com `noindex`                  | 3 de 25  | 0 de 25  |
|                                        | correta                                              | 11 de 25 | 21 de 25 |
|                                        | 500, só naquela visita                               | 11 de 25 | 4 de 25  |
| Autor, 503                             | "não encontrado", 200 com `noindex`                  | 3 de 25  | 0 de 25  |
|                                        | correta                                              | 10 de 25 | 14 de 25 |
|                                        | 500, só naquela visita                               | 12 de 25 | 11 de 25 |
| Endereço antigo, 503                   | 404                                                  | 5 de 15  | 0 de 15  |
| Endereço antigo, 404 do intermediário  | 404                                                  | 13 de 15 | 0 de 15  |
| `/news-sitemap.xml` e `/feed.xml`, 503 | vazio com 200, e vazio também depois da volta do CMS | 16 de 16 | 0 de 16  |
| Os três arquivos, 404 do intermediário | 500                                                  | 24 de 24 | 0 de 24  |

A divisão entre "correta" e 500 depende de onde a falha cai na renderização e varia de uma rodada para
outra; o que a correção garante é o zero da primeira linha de cada caso. Com o 404 do intermediário, tag e
autor respondem 500 antes e depois. `/sitemap.xml` com 503 respondia o índice com um arquivo de matérias
só: no corpus de teste é o índice inteiro, em produção seriam 5 de 14.

O pior caso era o dos arquivos. Eles eram rotas ISR: a publicação apaga a cópia, a leitura seguinte
falha, e `discovery()` respondia um documento vazio com 200, que o Next guardava pelo `revalidate` da
rota. O `s-maxage` de 60 s da resposta degradada não encurtava esse prazo.

- **Uma leitura de coleção nunca é "não encontrada"** (`list`, em `kalel/repository.ts`). O 404 de
  `/articles`, `/tags`, `/categories`, `/authors` ou `/media` é CMS fora do ar, venha de quem vier; a
  regra que a §7.37 aplicou à matéria agora vale para todas as leituras. A imagem segue a regra da
  matéria: só some com o erro do próprio Kal El.
- **Tag e autor** leem por `lib/archives.ts`, uma leitura por renderização dividida entre metadados e
  corpo, sem `catch`.
- **Endereço antigo**: a falha é relançada (500 naquela visita) em vez de virar `null`, que é 404.
- **`/sitemap.xml`, `/news-sitemap.xml` e `/feed.xml`** guardam em memória a última resposta boa do CMS
  (`lib/discovery-files.ts`, sobre o `stale-cache` dos sitemaps filhos). A publicação expira os três, e o
  pedido seguinte espera a lista nova; se o CMS falhar, sai a cópia. Sem cópia, 503 com `Retry-After`. O
  news-sitemap guarda as matérias, não o XML: a janela de 48 h vale a cada pedido, com cópia ou sem.
- `dynamic = 'force-dynamic'` nas três é necessário: o Next monta `/sitemap.xml` no build só pelo nome.
- **A lista de matérias desses três vem sempre do Kal El** (`FreshRead`), sem o cache de dados do Next. Numa
  rota montada a cada pedido, esse cache entrega a lista vencida e renova por trás; a matéria despublicada,
  que não gera webhook, ficaria no feed por mais uma janela inteira. Tags, autores e imagens seguem em cache.
- **Uma publicação alcança a leitura que já estava em andamento** (`change`, em `stale-cache.ts`). Antes, com
  duas publicações seguidas, a lista lida entre as duas era guardada como nova, e a segunda matéria ficava
  fora do news-sitemap por 5 minutos e do feed por 15. Vale também para os sitemaps de matérias, onde a
  leitura leva segundos. Os dois casos vieram da revisão independente e têm teste.
- As respostas 502 e 503 de `/media` saem com `no-store`, porque a Cloudflare guardava o erro.

**O que se perde.** A cópia vive na memória do processo: depois de um deploy, com o CMS fora, os três
respondem 503 até ele voltar. É o certo para um robô, que volta depois.

### 7.39 Endereços antigos, busca e dados das páginas (2026-12-22)

Do [diagnóstico do mesmo dia](./SEO-DIAGNOSTICO-2026-12-22.md).

- **A tabela de redirecionamentos recebeu as exceções do acervo** que a §4.5 e a §7.16 previam e que nunca
  tinham sido geradas: 234 cópias que a importação pulou e 16 endereços que a regra não deriva. Antes de
  entrar, cada um foi conferido no ar: os 250 davam 404, e 248 destinos respondiam 200 com a canônica
  certa. Os outros 2 são as matérias do item seguinte. `redirects:build` agora parte da tabela que existe;
  antes, `--apply` apagaria as regras escritas à mão. Por isso, um redirecionamento apagado no Kal El só sai
  do site quando a linha dele é apagada do arquivo; e, se duas fontes formam um laço, a de menor autoridade cai.
- **Slug com um hífen no fim é válido na leitura.** `slugify` tira os hífens antes de cortar em 120
  caracteres, e o corte deixou um no fim de duas matérias. `slugify` não muda: os endereços do acervo foram
  feitos com ele.
- **Arquivos do WordPress**: `/category/{pai}/{x}`, `/category/{x}/page/N`, `/{x}/page/N`, `/tag/{x}/page/N`,
  `/author/{x}/page/N` e os feeds de cada um têm destino, em um salto. As variações `/amp` e `/page/N` dos
  endereços da tabela também.
- **`/busca` saiu do `robots.txt`.** O bloqueio impedia o Google de ler o `noindex` da página, e um endereço
  de busca estava "indexado, mas bloqueado". Ele vinha do `SearchAction`, que saiu do JSON-LD: o Google
  aposentou a caixa de busca nos sitelinks em novembro de 2024. O custo de cada busca continua limitado em
  `lib/search.ts`.
- **Fora do índice**: autor sem matéria (também fora do `authors.xml`) e as páginas numeradas de autor e de
  ofertas.
- **`/ofertas/{slug}` tem `generateStaticParams`**, e com ele o `revalidate = 300` passa a valer: a oferta
  fica em cache como a matéria. Uma matéria comum pedida ali leva a canônica dela, não "Oferta não
  encontrada".
- **No mapeamento**: parágrafo que é só a marca de bloco de código (três crases, com ou sem `html`) e imagem de
  1×1 pixel são descartados; matéria sem capa usa a primeira imagem do texto com 600 px ou mais; `list` deixa
  de sair como `ItemList` sem itens.
