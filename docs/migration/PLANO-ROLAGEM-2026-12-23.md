# Plano: publicar o portal sem janela de erro (2026-12-23)

**Situação: aguardando a autorização do dono. Nada foi mudado no Coolify nem publicado.**

Troca o recurso do portal no Coolify, de **Docker Compose** para **Dockerfile com atualização em
rolagem**. Corrige o que o [RUNBOOK §4.5.2](./RUNBOOK.md) dizia do caminho.

## 1. Resumo

- **O problema.** Em cada publicação o site responde 502/503 por cerca de 25 s. Medido em 23/12, na
  publicação do PR #45: erro dos 202 s aos 226 s depois do pedido, versão nova no ar aos 234 s. A causa
  está no registro do Coolify: no modo Compose ele remove o contêiner antigo antes de iniciar o novo.
- **A saída.** No modo Dockerfile o Coolify 4.7.13 sobe o contêiner novo, espera o `HEALTHCHECK` e só
  então encerra o antigo. Se o novo não fica saudável, o antigo continua no ar e a publicação falha.
- **O caminho muda.** Trocar o modo no recurso atual, como o RUNBOOK dizia, apagaria variáveis, perderia
  a proteção posta depois da invasão de novembro e deixaria a volta difícil. O plano é **clonar o
  recurso**, ensaiar a cópia num endereço de teste e só então passar os domínios. O recurso de hoje fica
  parado e inteiro, pronto para voltar.
- **Prazo.** Cerca de 30 minutos, com dois builds de 4 minutos. O site deve atender durante todo o processo.

## 2. O que a conferência mostrou

Lido no código do Coolify 4.7.13 e do Traefik 3.6.25, as versões que estão no servidor. Uma revisão
independente refez a conferência, e as correções dela estão neste texto.

| O RUNBOOK §4.5.2 dizia                        | Hoje                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| A rolagem existe no modo Dockerfile           | Certo, e um build que falha deixa o site como está                                          |
| "Ligar **Rolling update**"                    | Essa opção não existe: a rolagem é automática quando não há porta no host nem nome fixo     |
| As variáveis já estão no recurso              | Faltam seis, que só existem no compose (§3.2)                                               |
| Sem `stop_grace_period` vale o padrão de 10 s | O Coolify usa 30 s; dá para manter os 20 s                                                  |
| (não dizia)                                   | Trocar o modo no próprio recurso **apaga** as variáveis `SERVICE_*` de endereço e o compose |
| (não dizia)                                   | A proteção de novembro (disco só leitura, limites) está só no compose (§3.3)                |
| (não dizia)                                   | Há dois volumes no mesmo caminho; no modo Dockerfile o contêiner não subiria (§3.4)         |
| (não dizia)                                   | A rolagem sozinha ainda pode dar alguns 502 no fim da troca (§3.5)                          |

## 3. O que o compose faz hoje e a cópia precisa repetir

### 3.1 Domínios

| Domínio                  | Uso                                                       |
| ------------------------ | --------------------------------------------------------- |
| `www.maquinanerd.com.br` | o site                                                    |
| `maquinanerd.com.br`     | o redirecionamento para o `www` (301) é do **Cloudflare** |
| a origem `sslip.io`      | por onde chega o webhook do Kal El; não pode sair         |

O redirecionamento do Coolify continua em "ambos": o modo `www` dele vale para o recurso inteiro e
quebraria o endereço do webhook. O DNS não muda.

### 3.2 Variáveis (só nomes)

A clonagem copia todas, com os valores, dentro do servidor. Nenhum segredo é lido nem digitado.
Estas seis existem só no compose e são criadas na cópia:

| Variável                | De onde vem                                 | Build | Execução |
| ----------------------- | ------------------------------------------- | ----- | -------- |
| `NEXT_PUBLIC_SITE_URL`  | `https://www.maquinanerd.com.br`            | sim   | sim      |
| `CONTENT_SOURCE`        | `kalel`                                     | sim   | sim      |
| `TRUST_PROXY`           | `true`                                      | sim   | sim      |
| `KAL_EL_WEBHOOK_SECRET` | referência a `${SERVICE_BASE64_64_WEBHOOK}` | sim   | sim      |
| `KAL_EL_PREVIEW_SECRET` | referência a `${SERVICE_BASE64_64_PREVIEW}` | sim   | sim      |
| `NODE_OPTIONS`          | `--max-old-space-size=768`                  | não   | sim      |

As duas referências são criadas como não literais, e a ordenação de variáveis do Coolify fica desligada
(o padrão). Se uma referência não fosse resolvida, a validação de ambiente pararia o build, antes de
tocar no site.

Já estão no recurso: `APP_ENV`, `KAL_EL_BASE_URL`, `KAL_EL_SITE_ID`, `KAL_EL_SERVICE_TOKEN`,
`KAL_EL_TIMEOUT_MS`, `MEDIA_ALLOWED_HOSTS`, `RATE_LIMIT_MAX`, `LOG_LEVEL`,
`NEXT_PUBLIC_OPAPRECO_ADS_ENABLED`, `NEXT_PUBLIC_OPAPRECO_ADS_ENDPOINT`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`,
`CINERIE_INTERNAL_URL` e `CINERIE_SERVICE_TOKEN`.

### 3.3 Proteção, limites e saúde

| No compose                           | Na cópia                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `init`, `read_only`                  | `--init --read-only`                                                            |
| `tmpfs` de `/tmp` e `/var/tmp`       | `--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=64m,mode=1777` e o de `/var/tmp`, 16m |
| `cap_drop: ALL`, `no-new-privileges` | `--cap-drop=ALL --security-opt=no-new-privileges:true`                          |
| limite de 256 processos              | `--pids-limit=256`                                                              |
| 1,5 CPU e 1536 MB                    | `limits_cpus=1.5` e `limits_memory=1536m`                                       |
| `stop_grace_period: 20s`             | `stop_grace_period=20`                                                          |
| `restart: unless-stopped`            | padrão do Coolify                                                               |
| `healthcheck`                        | o do Coolify, ligado, com os mesmos valores (abaixo)                            |
| rede própria                         | um destino novo, só do portal (abaixo)                                          |

Os quatro primeiros itens vão em _Custom Docker Options_. **Nenhuma opção pode conter `--ip`** (nem
`--ipc`): o Coolify procura esse texto e desliga a rolagem.

**Saúde.** Hoje a checagem do Coolify está desligada, e a do `Dockerfile` serviria para publicar. Mas num
**Restart** o Coolify não lê o `Dockerfile`: daria o contêiner novo por saudável sem esperar, e o site
ficaria alguns segundos sem rota. Por isso a cópia liga a checagem do Coolify com
`http://127.0.0.1:3000/api/health`, a cada 15 s, limite de 5 s e 5 tentativas. O host não pode ficar em
`localhost` (pode virar IPv6, em que o Next não escuta) nem o caminho em `/` (uma falha do CMS tiraria o
contêiner do ar).

**Rede.** No Compose o portal tem uma rede só dele. No modo Dockerfile ele entraria na rede do destino,
que neste servidor é compartilhada com outros serviços. Depois da invasão de novembro isso não é
aceitável. A cópia usa um destino novo, com uma rede só do portal; o Coolify liga o Traefik a ela.

### 3.4 Volume de imagens

O recurso tem dois volumes no mesmo caminho: o `portal-image-cache-v2`, em uso, e o
`portal-image-cache`, em que o invasor podia escrever e que está guardado como prova. O Compose monta só
o primeiro; o modo Dockerfile montaria os dois, e o Docker recusa. A cópia nasce com um volume novo e
vazio, e o registro repetido é apagado **só na cópia**. Os dois volumes originais não são tocados. As
imagens são otimizadas de novo no primeiro pedido de cada uma.

### 3.5 Roteamento

Quando o contêiner antigo recebe a ordem de parar, o Next deixa de aceitar conexões na hora, mas o
Traefik só o tira da lista quando ele termina. Nesse intervalo parte dos pedidos daria 502. A cópia leva
nos rótulos do Traefik:

- **nova tentativa** (`retry`, até 5 no total, a partir de 100 ms). O Traefik só tenta de novo se o pedido
  não chegou a ser enviado ao contêiner, então um webhook não é entregue duas vezes. Cada tentativa pode
  cair de novo no contêiner que está fechando, daí as 5; o ensaio mostra se bastam;
- **prioridade 1000** nas rotas https. Enquanto os dois recursos tiverem o mesmo domínio, o Traefik
  escolheria um ao acaso; com a prioridade, tudo vai para o novo assim que ele fica saudável.

O custo: os rótulos passam a ser escritos à mão. **Mudar um domínio no painel deixa de mudar a rota**: é
preciso editar os rótulos também, e uma publicação que muda rótulos tem um corte curto, porque o Coolify
encerra o antigo sem esperar.

## 4. Passo a passo

### Fase 0: preparar a cópia (o site não é tocado)

1. Criar no Coolify um destino com rede própria para o portal, no mesmo servidor.
2. Clonar o recurso para esse destino, sem copiar os volumes. A cópia nasce parada.
3. Na cópia, num pedido só para isso, mudar para o modo Dockerfile. Os domínios são recusados antes disso.
4. Na cópia: `/Dockerfile`, porta 3000 e as opções da §3.3; apagar o registro repetido do volume; criar as
   seis variáveis.
5. Pôr um domínio de teste `sslip.io` e os rótulos da §3.5, com o cabeçalho `noindex` escrito neles. Os
   middlewares que o Coolify repete em todos os contêineres vão idênticos aos gerados; o de nova
   tentativa tem nome único.
6. Conferir nomes de variáveis, volumes, rede e domínio antes de publicar.

### Fase 1: ensaio no endereço de teste

1. Publicar a cópia (build de cerca de 4 min). O build que falha não afeta o site.
2. Conferir `/api/health`, `/api/health?ready=1`, home, editoria, matéria, imagem, sitemap, notícias e
   feed.
3. Publicar de novo o mesmo commit e depois usar o **Restart**, medindo os dois a cada 250 ms.

**Só segue se:** tudo em 200, disco só leitura, limites e rede confirmados no contêiner, e **zero falha**
nas duas trocas.

### Fase 2: passar o site para a cópia

1. Pôr na cópia os três domínios da §3.1 e os rótulos deles. O Coolify avisa que já estão em uso; é
   esperado.
2. Publicar o mesmo commit: a imagem já existe, leva cerca de 30 s. O recurso antigo continua atendendo
   até o novo ficar saudável.
3. Confirmar, pelo id do build, que o `www`, o domínio sem `www` e a origem respondem pela versão nova.
4. Parar o recurso antigo. O contêiner é removido, mas o recurso, as variáveis, a imagem e os volumes
   ficam por 7 dias. Conferido no servidor: a limpeza noturna não apaga volumes e guarda as imagens
   recentes de cada recurso.

**Só para o antigo se:** 20 respostas seguidas em 200, todas da versão nova, nos três domínios.

### Fase 3: a publicação de verdade

1. Incorporar o PR com a documentação e publicar com build completo, medindo o tempo todo:

   ```bash
   node scripts/medir-publicacao.mjs --segundos 420
   ```

2. Conferir home, editoria, matéria, imagem, sitemap, notícias, feed e o webhook. O webhook conta como
   conferido quando o log mostra `revalidate.ok` de uma entrega real do Kal El.
3. Registrar o resultado aqui, no RUNBOOK §4.5 e em DECISIONS; apontar `rotacionar-segredos.ps1` para o
   recurso novo.

**Pronto quando:** a publicação inteira passa sem nenhuma resposta 5xx.

## 5. Como voltar

| Quando                                    | O que fazer                                                             | Tempo              |
| ----------------------------------------- | ----------------------------------------------------------------------- | ------------------ |
| Fases 0 e 1                               | Apagar a cópia. O site nunca saiu do recurso atual                      | imediato           |
| Fase 2, com o antigo ainda ligado         | Parar a cópia: o Traefik volta para o antigo                            | segundos           |
| Depois de parar o antigo                  | **Rollback** do antigo para `4f0a60b`, esperar saudável e parar o novo  | 1 min; 4 com build |
| Uma versão ruim, com o modo novo saudável | Rollback do recurso novo para a imagem anterior dele, também em rolagem | 30 s               |

- A volta usa **Rollback** com o commit inteiro, `4f0a60b4b4f8408b973102c00f208a637592a3ba`. O botão de
  iniciar compilaria o último commit do branch.
- Na volta ao compose, inicie o antigo **antes** de parar o novo. Ao parar o novo pode haver até 2 s de
  erro.
- **Nunca voltar a um commit anterior à correção de segurança de novembro** (`032e470`). As quatro
  imagens guardadas do recurso atual são posteriores a ela, e o recurso novo não tem imagem antiga.
- Durante os 7 dias, não publique no antigo nem mude variáveis ou domínios dele: a imagem deixaria de ser
  reaproveitada.

## 6. Riscos aceitos

- **Por 5 a 20 s, duas versões atendem juntas.** Uma página da versão antiga pode pedir ao contêiner novo
  um arquivo que só o antigo tem e receber 404. Hoje, nesse mesmo momento, o site inteiro dá erro.
- **Cache e nonces do webhook ficam na memória de cada contêiner.** Revalidar a mesma tag duas vezes não
  tem efeito, e o contêiner novo nasce com o cache frio, como hoje. Uma entrega que chegue na
  sobreposição pode ir só ao contêiner antigo; a página do novo se corrige no prazo do `revalidate`.
- **A cópia usa mais memória durante a troca:** até 1,5 GB a mais. O servidor tem 16 GB livres.
- **Segredos como argumento de build** continuam visíveis em `docker history` para quem tem acesso ao
  Docker do servidor, como hoje (RUNBOOK §4.5.1).

## 7. O que precisa de autorização

1. Criar no Coolify a rede do portal e a cópia do recurso, e publicá-la no endereço de teste.
2. Passar para ela os três domínios do site e parar o recurso atual, sem apagá-lo.
3. Incorporar o PR ao branch principal e publicar o site, medindo.

Apagar o recurso antigo não faz parte deste pedido. Fica para depois dos 7 dias, com outra
autorização.
