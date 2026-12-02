import { readFile } from 'node:fs/promises';

const url = 'https://api.apify.com/v2/acts/deepmine~meta-ad-library/run-sync-get-dataset-items'
  + '?timeout=120&maxTotalChargeUsd=0.10';

async function main(args) {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    console.log('Usage: node examples/meta-ads.mjs [--run]');
    return;
  }
  if (args.length && (args.length !== 1 || args[0] !== '--run')) {
    throw new Error('Usage: node examples/meta-ads.mjs [--run]');
  }
  let data = JSON.parse(await readFile(new URL('./meta-ads-input.json', import.meta.url), 'utf8'));
  if (args[0] === '--run') {
    const token = process.env.APIFY_TOKEN;
    if (!token) throw new Error('Set APIFY_TOKEN before running.');
    let response;
    try {
      response = await fetch(url, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(150_000),
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch {
      throw new Error('No usable response from Apify; check the run in Apify Console.');
    }
    if (!response.ok) throw new Error('Apify returned HTTP ' + response.status + '; check Apify Console.');
    try { data = await response.json(); } catch { throw new Error('Expected JSON from Apify.'); }
    if (!Array.isArray(data)) throw new Error('Expected a JSON array from Apify.');
  }
  console.log(JSON.stringify(data, null, 2));
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
