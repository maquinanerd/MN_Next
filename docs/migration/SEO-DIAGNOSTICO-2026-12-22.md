# Diagnóstico completo de SEO e correções (2026-12-22)

Pedido do dono: corrigir as páginas de tag e de autor e, em seguida, "corrija tudo, faça todos os
diagnósticos possíveis". Continua a [avaliação de 14/12](./SEO-AVALIACAO-2026-12-14.md). As decisões
técnicas estão em [DECISIONS §7.38 e §7.39](./DECISIONS.md).

## 1. Resumo

- **O site no ar está saudável.** Nenhuma das 324 páginas testadas tem erro, `noindex` indevido ou dado
  estruturado inválido, e as matérias recentes estão todas no índice do Google.
- **O risco estava nas falhas curtas do Kal El.** Uma falha de menos de um segundo logo depois de uma
  publicação esvaziava o sitemap do Google Notícias e o feed, e eles continuavam vazios depois que o CMS
  voltava. Também dizia ao Google que tags, autores e endereços antigos não existem. Corrigido.
- **250 endereços antigos do WordPress davam 404.** A tabela de redirecionamentos nunca tinha recebido
  essas exceções da migração. Corrigido, e cada destino foi conferido no ar.
- **2 matérias publicadas não abriam**, por causa de um hífen no fim do endereço. Corrigido.
- **Nada disso está no ar ainda**: as correções estão no branch `claude/tag-autor-falha-cms`.

## 2. O que foi diagnosticado

| Verificação                        | Amostra                                   | Resultado                                                               |
| ---------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------- |
| Sitemaps, feed e robots.txt no ar  | 14 arquivos, 46.974 endereços             | todos em 200, sem data futura; news-sitemap com 78 matérias de até 47 h |
| Páginas do sitemap, como Googlebot | 324                                       | todas em 200; canônica, título, h1, JSON-LD e `alt` certos              |
| Matérias mais vistas no Google     | 220                                       | 220 em 200                                                              |
| Endereços antigos vistos no Google | 220                                       | 218 chegam a uma página; 2 em 404, e nenhum dos 2 existe no backup      |
| Tags vistas no Google              | 40                                        | 40 em 200                                                               |
| Backup do WordPress (21/08)        | 41.318 matérias                           | 250 endereços sem destino no site, todos em 404 (§3.2)                  |
| Inspeção no Search Console         | 144 endereços                             | §4                                                                      |
| Código                             | rotas, sitemaps, dados, redirecionamentos | defeitos das seções 3.1 a 3.5                                           |

## 3. O que foi corrigido

### 3.1 Falha curta do Kal El

Medido em cópia local, com um CMS de teste que falha por menos de um segundo logo depois de uma
publicação. Respostas erradas em cada caso:

| Página                                                                                | O que o Google recebia                                     | Antes    | Depois  |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------- | ------- |
| Tag                                                                                   | "Tag não encontrada", com `noindex`                        | 3 de 25  | 0 de 25 |
| Autor                                                                                 | "Autor não encontrado", com `noindex`                      | 3 de 25  | 0 de 25 |
| Endereço antigo de matéria                                                            | 404, em vez de ir para a matéria                           | 18 de 30 | 0 de 30 |
| Sitemap do Google Notícias e feed                                                     | arquivo vazio, que continuava vazio depois da volta do CMS | 16 de 16 | 0 de 16 |
| Os três arquivos (sitemap, notícias e feed), quando falha o servidor na frente do CMS | erro 500                                                   | 24 de 24 | 0 de 24 |

Quando o CMS falha, a tag e o autor ainda podem responder erro 500 naquela visita. É de propósito: o Google
volta depois de um 500, e tira do índice a página que diz não existir. Os três arquivos mostram a última
cópia boa. Não vi nenhum desses casos em produção; o risco existia a cada publicação.

### 3.2 Endereços

| Problema                                                                | Tamanho              | Correção                                                                          |
| ----------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------- |
| Endereço antigo de matéria repetida, título longo ou caractere estranho | 250 endereços em 404 | redirecionamento direto para a matéria, gerado do backup de 21/08                 |
| Matéria com hífen no fim do endereço, em 404 e no sitemap               | 2 matérias           | o endereço passa a ser aceito                                                     |
| Paginação e feed dos arquivos antigos                                   | padrão, não contado  | `/category/x/page/2`, `/x/page/2`, `/tag/x/feed` e parecidos levam ao lugar certo |
| Categoria antiga e `/filmes/page/1` em dois saltos                      | padrão, não contado  | um salto só                                                                       |

O gerador da tabela também apagaria as 16 regras escritas à mão na primeira vez em que fosse usado; agora
elas ficam.

### 3.3 Atraso no sitemap do Google Notícias e no feed

Achados na revisão independente das correções e já corrigidos:

- com duas publicações seguidas, a segunda podia ficar fora do sitemap do Google Notícias por 5 minutos e do
  feed por 15;
- uma matéria despublicada podia continuar nos dois por mais uma janela inteira.

### 3.4 Índice do Google

| Problema                                                      | Correção                                                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Um endereço de busca indexado "apesar de bloqueado no robots" | a busca sai do robots.txt, para o Google ler o `noindex` dela; o dado que a divulgava foi tirado |
| Autor sem matéria (`/autor/ferreira`) indexável e no sitemap  | `noindex` e fora do sitemap; volta com a primeira matéria                                        |
| Páginas numeradas de autor e de ofertas indexáveis            | `noindex, follow`, como nas editorias e nas tags                                                 |
| `/ofertas/{matéria comum}` dizia "Oferta não encontrada"      | aponta para o endereço da matéria                                                                |

### 3.5 Dados das páginas

| Problema                                                                                 | Correção                                                          |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Matéria com três crases e "html" como descrição no Google e como primeira linha do texto | a marca some do texto e da descrição                              |
| Matéria sem capa (5 de 278 na amostra) compartilhada com a imagem genérica               | usa a primeira imagem do texto, quando há uma de 600 px ou mais   |
| Imagem invisível de 1×1 pixel no texto de matérias antigas                               | descartada                                                        |
| Editorias descritas como "Tudo sobre X no Máquina Nerd."                                 | descrição própria de cada uma, enquanto o Kal El não tiver a dele |
| Tag sem dado estruturado de coleção                                                      | `CollectionPage` com a lista de matérias                          |
| Home e busca sem o endereço do feed no cabeçalho                                         | incluído                                                          |
| Matéria do tipo lista sairia como `ItemList` vazio (nenhum caso no ar)                   | sai como `NewsArticle`                                            |

## 4. Search Console

Últimos 28 dias: 1.089 cliques, 339.355 impressões, posição média 15,7. Sitemaps sem erro, canônica do
Google sempre igual à do site, nenhum aviso de dado estruturado.

| Grupo                           | No índice | Observação                                                                                        |
| ------------------------------- | --------- | ------------------------------------------------------------------------------------------------- |
| Matérias recentes               | 25 de 25  |                                                                                                   |
| Matérias de out. a dez.         | 20 de 20  |                                                                                                   |
| Matérias de jul. a out.         | 15 de 20  | 2 lidas e não indexadas; 3 que o Google não conhece                                               |
| Matérias de mar. a abr.         | 15 de 20  | 1 lida e não indexada; 4 que o Google não conhece                                                 |
| Matérias de ago. a set. de 2025 | 10 de 20  | as outras 10 o Google não conhece                                                                 |
| Editorias                       | 6 de 6    |                                                                                                   |
| Autores                         | 4 de 6    | 2 conhecidos e ainda não lidos                                                                    |
| Tags do sitemap                 | 11 de 24  | 7 lidas e não indexadas; 4 ainda não lidas; 2 com o `noindex` que o Google leu em maio, já tirado |

`/videos`, `/page/2` e `/cinema/page/2` seguem no índice com o `noindex` já no ar: saem quando o Google
reler as páginas.

## 5. O que não foi corrigido

- **A busca do site não ignora acento** ("aneis" não acha "anéis"). Quem busca é o Kal El, que fica em
  outro repositório.
- **Matérias antigas que o Google não conhece.** Estão no sitemap e respondem certo; não achei defeito
  técnico. É ritmo de rastreamento.
- **172 posts do WordPress ficaram fora da importação** de setembro: sem editoria, de teste ou de demonstração. Os
  endereços deles seguem sem destino; nenhum apareceu entre os 220 mais vistos no Google.
- **2 endereços antigos em 404** (`/criaturas-senhor-dos-aneis-mais-aterrorizantes/` e
  `/lie-to-me-retorno-reboot/`, 116 impressões em 90 dias). Não há matéria equivalente no site nem no
  backup.
- **Matéria sem capa e sem imagem no texto** continua com a imagem genérica: a capa se põe no Kal El.
- **`http://maquinanerd.com.br` passa por dois saltos** até o `www`. É o que o HSTS pede.

## 6. Depois de publicar

1. Conferir no ar as 250 regras, as 2 matérias com hífen, o `robots.txt` e os três arquivos.
2. No Search Console, pedir nova leitura das 2 matérias com hífen e acompanhar "Indexada, mas bloqueada
   pelo robots.txt", que deve zerar.

## 7. Testes

- 932 testes automáticos passam, 69 deles novos. Os 44 escritos para os defeitos do diagnóstico falham no
  código antigo.
- Tipos, lint e formato certos; site montado sem erro.
- Navegador: 43 de 43 com o CMS de teste e 465 no acervo fixo, com 30 pulados por só valerem em outra largura de
  tela. Um teste de clique no anúncio estourou o tempo com a máquina carregada; repetido 10 vezes, passou nas 10.
  A comparação de imagens das telas não foi rodada: nada mudou no visual.
- Duas revisões independentes. A primeira achou os atrasos da seção 3.3 e pontos menores; a segunda, um
  defeito raro criado por uma dessas correções. Tudo corrigido, com teste para os defeitos de comportamento.
- A medida da seção 3.1 foi repetida depois das correções da primeira revisão. As da segunda mudam o que
  acontece quando duas leituras seguidas falham, e estão cobertas por teste automático.
