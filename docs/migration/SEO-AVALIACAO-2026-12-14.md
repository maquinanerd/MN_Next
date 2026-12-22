# Avaliação de SEO — sitelinks, Google Notícias e Search Console (2026-12-14)

Responde a três perguntas do dono: por que o site não tem sitelinks, se as notícias aparecem no
Google Notícias e se o Search Console está em ordem. Continua a
[auditoria de 30/10](./SEO-AUDITORIA-2026-10-30.md) e o
[diagnóstico de indexação de 27/11](./INDEXACAO-2026-11-27.md).

**Fontes**

- Search Console (`sc-domain:maquinanerd.com.br`): API até 13/12 e painel, lidos em 14/12.
- Busca do Google e Google Notícias em pt-BR, no Chrome do dono, em 14/12.
- Site no ar em 14/12: páginas principais, os sitemaps de matérias, 8 URLs em detalhe e 10 matérias cronometradas.
- Chrome UX Report (15/11 a 12/12), PageSpeed, GA4, painel de status da Pesquisa Google.
- Este repositório, na ponta `c6e1311`, que é a versão no ar desde 28/11.

Nada foi alterado no site, no Search Console ou no CMS.

---

## 1. Respostas

| Pergunta                        | Resposta                                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Por que não há sitelinks?       | O Google decide sozinho, e hoje tem pouco motivo: quase ninguém busca a marca, e 5 das 7 editorias do menu estão paradas ou vazias. Não há erro que bloqueie. |
| Está no Google Notícias?        | **Sim.** Matérias aparecem lá com 2 horas de publicadas. Mas o Google quase não as recomenda: 174 impressões e 5 cliques em 3 meses no Google Notícias.       |
| O Search Console está em ordem? | **Na configuração, sim**: sitemaps lidos, sem punição, sem problema de segurança, erros 5XX zerados. **No resultado, não**: os cliques caíram 34% em 28 dias. |

O achado que mais importa e é simples de corrigir: **o site não tem favicon**. O `/favicon.ico`
responde 404, e por isso o Google mostra um globo genérico na busca e no Google Notícias, que usa o
favicon como logo do veículo.

---

## 2. Sitelinks

**Como funciona.** Sitelinks são automáticos: não existe pedido, marcação nem botão no Search Console.
O Google mostra quando entende que ajudam quem busca a marca, e recomenda títulos claros, estrutura
lógica e links internos concisos ([documentação](https://developers.google.com/search/docs/appearance/sitelinks)).

**O que foi observado na busca por "máquina nerd"**

- O canal do YouTube aparece em 1º. O site aparece em 2º, sem sitelinks e com o globo no lugar do ícone.
- `/sobre`, `/videos` e `/page/2` aparecem soltas, mais abaixo. É o Google testando páginas do site e
  escolhendo mal, porque as boas candidatas não se destacam.
- Em 90 dias, a busca "máquina nerd" teve **148 impressões e 32 cliques**, menos de duas por dia.

**Por que não aparecem** (inferência, confiança alta nos dois primeiros)

1. **Pouca busca pela marca.** Sitelink é atalho para quem já procura o site. É o fator de maior peso e
   não se resolve com código.
2. **O menu leva a páginas paradas.** São essas as candidatas naturais a sitelink:

   | Editoria    | Última matéria | Situação                         |
   | ----------- | -------------- | -------------------------------- |
   | Cinema      | 14/12/2026     | ativa                            |
   | Séries e TV | 14/12/2026     | ativa                            |
   | Quadrinhos  | 22/07/2026     | parada há quase 5 meses          |
   | Games       | 09/07/2026     | parada há 5 meses                |
   | Especiais   | 02/07/2026     | parada há 5 meses                |
   | Animes      | 13/05/2026     | 2 matérias no total              |
   | Vídeos      | nenhuma        | **vazia**, indexada e no sitemap |

3. **A identidade que o site declara está errada.** O `sameAs` do JSON-LD e os ícones do rodapé apontam para:
   - `instagram.com/maquinanerd`: **página não existe**. O perfil que o Google lista é `@maquina.nerd`.
   - `facebook.com/maquinanerd`: "conteúdo não disponível", aberto com a conta do dono conectada.
   - `cinerie.com`: é outro site. `sameAs` serve para perfis da mesma entidade.
4. **Sem favicon** (§5.1), o resultado da marca parece menos confiável para quem busca.

**O que já está certo:** nome do site correto na busca, marcação `WebSite` e `NewsMediaOrganization`,
menu em HTML com nomes curtos, home indexada e relida em 14/12.

---

## 3. Google Notícias e Discover

**As matérias entram, e rápido.** Das 17 matérias recentes inspecionadas, **17 estão indexadas**. As mais
novas foram lidas pelo Google em até 5 minutos depois de publicadas.

| Onde                         | 21/09–18/10              | 19/10–15/11      | 16/11–13/12      |
| ---------------------------- | ------------------------ | ---------------- | ---------------- |
| Aba "Notícias" da busca      | 99 cliques               | 165 cliques      | **231 cliques**  |
| Aba "Notícias" da busca      | 4.472 impressões         | 4.959 impressões | 7.736 impressões |
| Google Notícias (site e app) | 1 clique / 29 impressões | 1 / 69           | 3 / 76           |
| Discover                     | zero                     | zero             | zero             |

- A aba "Notícias" cresceu, mas caiu em dezembro: 72 cliques na semana de 26/11, 35 na de 03/12.
- Estar presente não é ser recomendado. Página inicial do Google Notícias, "Para você" e Discover
  dependem de o Google reconhecer o site como fonte, e isso ainda não aconteceu.

**O que atrapalha**

1. **Logo.** O Google Notícias usa o favicon como logo e o nome do site como título do veículo. Não é mais
   possível cadastrar logo, feed ou página no Publisher Center
   ([aviso do Google](https://support.google.com/news/publisher-center/answer/15898024?hl=en)). Sem favicon, sem logo.
2. **Paginação entrando como notícia.** "página 5148" e "página 5151" aparecem no Google Notícias como se
   fossem matérias. São as páginas `/page/N`, todas indexáveis: 748 impressões e **zero clique** em 90 dias
   na busca (somadas às `/page/N` das editorias).
3. **Transparência.** A [política do Google Notícias](https://support.google.com/news/publisher-center/answer/6204050)
   pede informação sobre autores, veículo, empresa e contato. Hoje todas as matérias novas são assinadas por
   "Maquinista", cuja página não tem descrição; `/sobre` não diz quem faz o site, embora a descrição prometa isso;
   e `/contato` redireciona para uma página de tag.

---

## 4. Search Console

### 4.1 O que está em ordem

| Item                       | Situação em 14/12                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------------------- |
| Sitemaps                   | processados, 0 erro: índice com 46.580 URLs (lido em 12/12), notícias com 163 (13/12)                 |
| Sitemaps de matérias no ar | os 10 respondem 200 em até 1,5 s. Em 27/11 levavam até 30 s e um dava 500: **PR #40 resolveu**        |
| Ações manuais e segurança  | nenhum problema                                                                                       |
| Erros 5XX                  | praticamente zero desde 31/10. Os "48%" do painel são setembro e outubro, dentro da janela de 90 dias |
| Páginas indexadas          | 27,5 mil (26,2 mil em 22/10)                                                                          |
| "Detectada, não indexada"  | 21.742 (24.397 em 22/10)                                                                              |
| "Rastreada, não indexada"  | 30.848 (32.268 em 22/10)                                                                              |
| Breadcrumb                 | 0 inválido                                                                                            |
| Estabilidade visual (CLS)  | **0,00** em dados reais (era 0,23 em outubro)                                                         |

As 22.612 páginas "excluídas por noindex" são tags com poucas matérias, por decisão do projeto.

### 4.2 O que não está bem: os cliques caíram

| 28 dias       |   Cliques | Impressões | Posição |
| ------------- | --------: | ---------: | ------: |
| 21/09 a 18/10 |     1.469 |    162.028 |    14,1 |
| 19/10 a 15/11 |     1.696 |    197.538 |    13,6 |
| 16/11 a 13/12 | **1.114** |    262.819 |    18,4 |

- **A queda tem dia: 03/11.** No celular, as impressões foram de 6.888 (02/11) para 3.743 (03/11), na mesma
  posição média (8,8). Cinema e Séries, matéria nova e antiga, caíram juntas. Desde meados de novembro o
  patamar é de 270 a 320 cliques por semana, contra 500 a 650 em outubro.
- **Causa não determinada.** Foi uma semana antes do core update de novembro (10 a 24/11), então não foi ele
  que começou. Em 03/11 também entraram os anúncios nas colunas laterais, mas só no computador, e a queda foi
  sobretudo no celular.
- **Publicar mais não trouxe mais cliques.** A partir de 12/11 o site passou de cerca de 37 para 95 matérias
  por dia. As matérias com até 7 dias rendiam 246 cliques na semana de 27/10 e rendem de 175 a 202 agora.
- **O core update de dezembro foi anunciado em 24/11 e estava em andamento na data desta avaliação**
  ([painel oficial](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history)): começou em 02/12
  e terminou em 18/12. _Corrigido em 22/12: a versão original dizia que ele ainda não tinha começado._

**Não comemore as impressões.** A alta de dezembro vem de buscas em inglês, no computador, com zero clique
("western film", "dollars trilogy", "power series"): entre 10 e 13/12, 57 mil impressões no computador deram
30 cliques. O padrão é de robô, não de leitor (inferência). Acompanhe **cliques** e **celular**.

### 4.3 Velocidade

O Search Console marca **1.971 URLs como "precisam de melhorias" e nenhuma como boa**. O motivo é um só:

| Métrica real (p75)      | Valor | Limite "bom" |
| ----------------------- | ----: | -----------: |
| LCP (imagem principal)  | 3,4 s |        2,5 s |
| TTFB (resposta inicial) | 1,8 s |        0,8 s |
| INP                     | 69 ms |       200 ms |
| CLS                     |  0,00 |         0,10 |

Medido em 10 matérias em 14/12, cinco recentes e cinco do acervo: **0,12 s** quando a página está na Cloudflare e
de **0,9 a 3,8 s** quando não está. No laboratório a mesma matéria tira 97 de 100: o peso está na espera pelo
servidor, não no código da página.

**A causa provável está no código.** A matéria declara validade de 300 s (`app/[categoria]/[slug]/page.tsx:20`), mas
o site responde `s-maxage=60`. Ela busca a próxima matéria com `listLatest` (`lib/content/pages.ts:306`), que usa a
validade e a etiqueta da home (`packages/content/src/kalel/repository.ts:518`). O efeito é duplo: toda matéria vence
em 60 s, e cada publicação nova invalida no servidor **todas** as matérias, não só a home. Com 46 mil matérias e
cerca de 95 publicações por dia, quase toda visita pega página vencida.

---

## 5. Problemas encontrados

### 5.1 Favicon inexistente — alto impacto, correção simples

`packages/seo/src/metadata.ts:76` declara `/favicon.ico` e `/brand/apple-touch-icon.png`. Nenhum dos dois
arquivos existe em `public/`; ambos respondem 404, inclusive para o Googlebot-Image. O próprio Google registra
`/favicon.ico` como "Não encontrado (404)" em 26/11. Depois de corrigido, o ícone leva de dias a semanas para
aparecer ([documentação](https://developers.google.com/search/docs/appearance/favicon-in-search)).

### 5.2 Matérias repetidas — alto impacto

Das 1.405 matérias de 28/11 a 14/12, **198 (14%) têm outra com título quase igual** no mesmo período
(comparação das palavras do endereço; parte pode ser desdobramento legítimo). Exemplos conferidos:

| Caso                     | O que acontece                                                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Percy Jackson na Netflix | duas matérias no mesmo dia, uma com saída em 3/01 e outra em 4/01. Dividem a busca: 931 e 926 impressões no celular, **1 clique cada** |
| Jurassic World Rebirth   | uma diz que sai em 31/12, outra em 28/12, e as duas seguem no ar                                                                       |
| Clayface no digital      | mesmo `<title>` em duas URLs (`…-milhoes` e `…-milhoes-2`)                                                                             |

O final `-2` mostra que o CMS recebeu o mesmo título de novo e criou outra página em vez de atualizar a primeira.
No acervo inteiro há **até 1.230 endereços** com final numérico cujo original também está no ar; quase todos são
de antes da migração.

### 5.3 Marcação de "produto" em notícia — médio, caindo

As aparições como "snippet de produto" eram 3 por dia em outubro e saltaram para 199 em **31/10**, dia em que
entraram os anúncios do OpaPreço. O Google lia o preço do anúncio como se fosse da matéria. O pico foi de 509 em
14/11; em dezembro são de 30 a 130 por dia. O `robots.txt` do OpaPreço já bloqueia `/v1/ads/`, o que deve encerrar o
caso conforme as páginas forem relidas. Só acompanhar.

---

## 6. Plano

| #   | Prioridade | O quê                                                                                                       | Onde              |
| --- | ---------- | ----------------------------------------------------------------------------------------------------------- | ----------------- |
| 1   | P0         | Criar `favicon.ico` (48 px ou mais) e `apple-touch-icon.png`; depois do deploy, pedir nova leitura da home  | portal            |
| 2   | P0         | Corrigir Instagram e Facebook no rodapé e no `sameAs`; tirar o Cinerie do `sameAs` (o link do rodapé fica)  | portal            |
| 3   | P0         | `noindex, follow` em `/page/N`; o acervo continua nos sitemaps e nas editorias                              | portal            |
| 4   | P0         | Não criar página nova para assunto já publicado: atualizar a existente, com a data corrigida                | MN-Prime / Kal El |
| 5   | P1         | `/videos` vazia fora do sitemap e com `noindex` enquanto não houver matéria                                 | portal            |
| 6   | P1         | `/sobre` com responsável e empresa, `/contato` de verdade, descrição na página do autor                     | portal + dono     |
| 7   | P1         | Separar a "próxima matéria" da validade e da etiqueta da home, para a matéria durar mais no cache (§4.3)    | portal            |
| 8   | P1         | Games, Quadrinhos, Animes e Especiais: voltar a publicar ou tirar do menu principal                         | decisão do dono   |
| 9   | P2         | Unir as repetidas com redirecionamento 301, começando pelas que têm clique                                  | Kal El            |
| 10  | P2         | Link para o site no canal do YouTube, no Instagram e nas descrições dos vídeos: é o que cria busca de marca | dono              |

**O que esperar.** Os itens 1 a 3 arrumam a aparência e a identidade. Sitelinks, "Para você" e Discover vêm
de busca pela marca e de confiança na fonte: nenhuma correção garante que apareçam, nem quando.

**Como conferir:** favicon na busca por "máquina nerd" em 2 a 4 semanas; cliques semanais no celular (214 na
semana de 03/12); impressões da marca (148 em 90 dias); URLs "boas" em Core Web Vitals (hoje, nenhuma).

---

## 7. O que não foi verificado

- **Quanto o item 7 melhora a velocidade real.** A causa foi lida no código e no cabeçalho, não testada com a correção.
- **Por que os cliques caíram em 03/11.** Só a data e o formato da queda são conhecidos.
- **Se os perfis `@maquina.nerd` e do Facebook são do dono**, e qual é o endereço certo do Facebook.
- **As 20 mensagens não lidas do Search Console**: a lista não abriu na automação.
- **Cada par de matérias repetidas**: a contagem é por semelhança de endereço; foram abertas 7 matérias.
- **GA4** só conta quem aceita cookies (422 sessões orgânicas em 28 dias); não serve de total.
