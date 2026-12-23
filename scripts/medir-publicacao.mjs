/**
 * Mede o portal durante uma publicação: um pedido a cada N ms, sempre a um endereço que o
 * Cloudflare não tem guardado, e a versão (o id do build do Next) que respondeu cada um.
 *
 *   node scripts/medir-publicacao.mjs --segundos 420
 *   node scripts/medir-publicacao.mjs --base https://origem.sslip.io --cada 250 --segundos 60
 *
 * Só lê páginas públicas. O pedido seguinte sai na hora certa mesmo que o anterior ainda não
 * tenha voltado: esperar por ele esconderia justamente os segundos lentos da troca. Qualquer
 * resposta diferente de 200 conta como falha, inclusive o 404 em texto que o Traefik dá quando
 * não há rota. Sai com código 1 se houver alguma.
 */
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    base: { type: 'string', default: 'https://www.maquinanerd.com.br' },
    caminho: { type: 'string', default: '/cinema' },
    cada: { type: 'string', default: '3000' },
    segundos: { type: 'string', default: '60' },
    limite: { type: 'string', default: '20000' },
  },
});

const every = Number(values.cada);
const total = Number(values.segundos) * 1000;
const timeout = Number(values.limite);
if (![every, total, timeout].every((n) => Number.isFinite(n) && n > 0)) {
  throw new Error('--cada, --segundos e --limite precisam ser números maiores que zero');
}

const started = Date.now();
const results = [];
let lastBuild;

const seconds = (ms) => (ms / 1000).toFixed(1).padStart(6);

async function probe() {
  const at = Date.now() - started;
  const url = new URL(values.caminho, values.base);
  url.searchParams.set('x', `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);
  let status;
  let build;
  try {
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(timeout) });
    status = response.status;
    // O id do build vem no payload do App Router, escapado: `\"b\":\"<id>\"`.
    build = /\bb\\?":\\?"([\w-]{15,30})\\?"/.exec(await response.text())?.[1];
  } catch (error) {
    status = error.name === 'TimeoutError' ? 'sem resposta' : 'sem conexão';
  }
  const took = Date.now() - started - at;
  results.push({ at, status, build, took });
  if (status !== 200) console.log(`${seconds(at)} s  FALHA ${status}  (${took} ms)`);
  if (build && build !== lastBuild) {
    console.log(`${seconds(at)} s  versão ${build}`);
    lastBuild = build;
  }
}

console.log(`${new Date().toISOString()}  ${values.base}${values.caminho}  a cada ${every} ms por ${total / 1000} s`);
const pending = [];
for (let next = 0; next < total; next += every) {
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, started + next - Date.now())));
  pending.push(probe());
}
await Promise.all(pending);

const failures = results.filter((r) => r.status !== 200).sort((a, b) => a.at - b.at);
const times = results.map((r) => r.took).sort((a, b) => a - b);
const versions = new Map();
for (const { build } of results) if (build) versions.set(build, (versions.get(build) ?? 0) + 1);

console.log(
  `\npedidos ${results.length} | falhas ${failures.length} | mediana ${times[times.length >> 1]} ms | pior ${times.at(-1)} ms`,
);
for (const [build, count] of versions) console.log(`versão ${build}: ${count} respostas`);
if (failures.length) {
  console.log(`janela de falha: de ${seconds(failures[0].at)} s a ${seconds(failures.at(-1).at)} s`);
  process.exitCode = 1;
}
