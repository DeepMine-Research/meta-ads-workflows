import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { convert } from '../migrations/convert_input.mjs';

const path = relative => new URL('../' + relative, import.meta.url);
const read = relative => readFileSync(path(relative), 'utf8');
const json = relative => JSON.parse(read(relative));
const spy = json('n8n/meta-ads-competitor-spy-slack-notion.json');
const leads = json('n8n/meta-ads-advertiser-leads-sheets.json');
const node = (workflow, name) => workflow.nodes.find(n => n.name === name);
const config = { slackChannelId: 'C100', notionDataSourceId: '00000000000000000000000000000000', notionTitleProperty: 'Name' };
const plain = value => JSON.parse(JSON.stringify(value));

function execute(workflow, step, { body, state = {}, receipts = [], alerts = [] } = {}) {
  return plain(runInNewContext('(function () {\n' + node(workflow, step).parameters.jsCode + '\n})()', {
    $input: { first: () => ({ json: { body } }), all: () => receipts.map(json => ({ json })) },
    $getWorkflowStaticData: () => state,
    $: name => {
      if (name === 'Configure') return { first: () => ({ json: config }) };
      assert.equal(name, 'Prepare Creative Alerts');
      return { all: () => alerts };
    },
  }, { timeout: 1000 }));
}

test('Node converts both documented inputs identically to Python and validates every output key', () => {
  const contract = json('migrations/contracts.json')['deepmine/meta-ad-library'];
  const types = { integer: 'number', boolean: 'boolean', string: 'string' };
  const keys = new Set();
  for (const profile of ['apify-facebook-ads', 'curious-coder-ads']) {
    const examples = read('migrations/from-' + profile + '.md').matchAll(/```json\n([\s\S]*?)\n```/g);
    const [before, after] = Array.from(examples, ([, body]) => JSON.parse(body));
    const result = convert(profile, before);
    assert.deepEqual(result, { input: after, notes: [] });
    const python = spawnSync('python3', [fileURLToPath(path('migrations/convert_input.py')), profile, '-'], {
      input: JSON.stringify(before), encoding: 'utf8',
    });
    assert.equal(python.status, 0, python.stderr);
    assert.deepEqual(result.input, JSON.parse(python.stdout));
    for (const [key, value] of Object.entries(result.input)) {
      keys.add(key);
      const field = contract[key];
      assert.ok(field, key);
      if (field.type === 'array') {
        assert.ok(Array.isArray(value));
        assert.ok(value.every(v => typeof v === field.items.type));
      } else {
        assert.equal(typeof value, types[field.type]);
        if (field.type === 'integer') assert.ok(Number.isSafeInteger(value) && value >= field.minimum);
        if (field.enum) assert.ok(field.enum.includes(value));
      }
    }
  }
  assert.deepEqual([...keys].sort(), Object.keys(contract).sort());
});

test('Node rejects incompatible scopes and configuration', () => {
  const urls = [{ url: 'https://www.facebook.com/Gymshark/' }];
  const invalid = [
    ['apify-facebook-ads', { startUrls: urls, onlyAdsNewerThan: '2026-02-29' }, /valid calendar date/],
    ['apify-facebook-ads', { startUrls: urls, enrichWithEcommerceData: true }, /separate migration/],
    ['apify-facebook-ads', { startUrls: urls, resultsLimit: false }, /positive safe integer/],
    ['curious-coder-ads', { urls, count: 20 }, /Global counts/],
    ['curious-coder-ads', { urls, proxy: [] }, /custom proxy/],
    ['curious-coder-ads', { urls, 'scrapePageAds.activeStatus': 'toString' }, /unsupported value/],
    ['curious-coder-ads', { urls: [{ url: 'https://www.facebook.com/share/p/123/' }] }, /original Facebook Page/],
    ['curious-coder-ads', { urls: [{ url: 'https://www.facebook.com/ads/library/?country=US' }] }, /identify an ad/],
    ['curious-coder-ads', { urls: [...urls, {
      url: 'https://www.facebook.com/ads/library/?q=x&sort_data[mode]=relevancy_monthly_grouped',
    }] }, /different sorts/],
  ];
  for (const [profile, before, expected] of invalid) assert.throws(() => convert(profile, before), expected);
});

test('Node quickstart defaults to an offline input preview', () => {
  const preview = spawnSync(process.execPath, [fileURLToPath(path('examples/meta-ads.mjs'))], { encoding: 'utf8' });
  assert.equal(preview.status, 0, preview.stderr);
  assert.deepEqual(JSON.parse(preview.stdout), json('examples/meta-ads-input.json'));
});

test('creative watch filters non-ad rows, deduplicates by ID and preserves media links', () => {
  const state = { deliveredAdIds: { '10': '2026-12-01' } };
  const body = [
    { rowType: 'summary', adArchiveId: '15' }, { rowType: 'ad', adArchiveId: '10' },
    { rowType: 'ad', adArchiveId: '90071992547409939', pageName: 'Shoes', body: 'New shoes',
      imageUrl: 'https://example.com/image.png', videoUrl: 'https://example.com/ad.mp4',
      linkUrl: 'https://example.com/offer' },
    { rowType: 'ad', adArchiveId: '90071992547409939' },
    { rowType: 'ad', adArchiveId: '14', videoUrl: 'javascript:alert(1)' },
    { rowType: 'ad', adArchiveId: 90071992547409940 },
  ];
  const alerts = execute(spy, 'Prepare Creative Alerts', { body, state });
  assert.deepEqual(alerts.map(a => a.json.adId), ['90071992547409939', '14']);
  const [first, second] = alerts.map(a => a.json);
  for (const phrase of ['New shoes', 'https://example.com/image.png', 'https://example.com/ad.mp4', 'https://example.com/offer']) {
    assert.ok(first.slack.text.includes(phrase), phrase);
    assert.ok(first.notion.children.some(block => block.paragraph.rich_text[0].text.content.includes(phrase)), phrase);
  }
  assert.equal(first.slack.mrkdwn, false);
  assert.doesNotMatch(JSON.stringify(second), /javascript:/);
  assert.deepEqual(Object.keys(state.deliveredAdIds), ['10']);
  assert.throws(() => execute(spy, 'Remember Delivered Ads', { receipts: [{ ok: true }, { ok: false }], state, alerts }),
    /did not acknowledge/);
  assert.deepEqual(Object.keys(state.deliveredAdIds), ['10']);
  execute(spy, 'Remember Delivered Ads', { receipts: [{ ok: true }, { ok: true }], state, alerts });
  assert.deepEqual(execute(spy, 'Prepare Creative Alerts', { body, state }), []);
});

test('advertiser workflow upserts by exact page ID and exports no contact fields', () => {
  const body = [
    { pageId: '00180', advertiser: 'Old', email: 'sales@example.com' },
    { pageId: '00180', advertiser: '=Formula', activeAds: 8, phone: '555-0100',
      website: 'https://example.com', adLandingUrl: 'https://example.com/offer' },
    { pageId: '100', advertiser: 'No landing', website: 'javascript:alert(1)' },
    { pageId: '202', advertiser: '' },
  ];
  const rows = execute(leads, 'Prepare Advertiser Rows', { body }).map(r => r.json);
  assert.deepEqual(rows.map(r => r.pageId), ['00180', '100']);
  assert.equal(rows[0].advertiser, '=Formula');
  assert.equal(rows[0].adLandingUrl, 'https://example.com/offer');
  assert.equal(rows[0].website, 'https://example.com');
  assert.equal(rows[1].adLandingUrl, '');
  assert.equal(rows[1].website, '');
  assert.ok(rows.every(r => !('email' in r) && !('phone' in r)));
  const sheet = node(leads, 'Append or Update Advertisers').parameters;
  assert.deepEqual(sheet.columns.matchingColumns, ['pageId']);
  assert.equal(sheet.options.cellFormat, 'RAW');
  assert.deepEqual(sheet.columns.schema.map(column => column.id), Object.keys(rows[0]));
});

test('workflows import inactive, read only successful datasets and skip empty deliveries', () => {
  for (const workflow of [spy, leads]) {
    assert.equal(workflow.active, false);
    assert.deepEqual(workflow.pinData, {});
    const names = new Set(workflow.nodes.map(n => n.name));
    assert.equal(names.size, workflow.nodes.length);
    for (const [from, connections] of Object.entries(workflow.connections)) {
      assert.ok(names.has(from));
      for (const { node: to } of connections.main.flat()) assert.ok(names.has(to));
    }
    const check = node(workflow, 'Check Actor Success').parameters.jsCode;
    const result = status => runInNewContext('(function () {\n' + check + '\n})()', {
      $input: { first: () => ({ json: { data: { status, defaultDatasetId: 'test' } } }) },
    });
    assert.throws(() => result('TIMED-OUT'), /did not succeed/);
    assert.equal(result('SUCCEEDED')[0].json.datasetId, 'test');
    assert.equal(workflow.connections['Check Actor Success'].main[0][0].node, 'Read Dataset');
    assert.equal(node(workflow, 'Read Dataset').parameters.options.response.response.fullResponse, true);
    assert.match(node(workflow, 'Start Actor').parameters.url, /timeout=240&maxTotalChargeUsd=0.25$/);
  }
  assert.deepEqual(execute(spy, 'Prepare Creative Alerts', { body: [] }), []);
  assert.deepEqual(execute(leads, 'Prepare Advertiser Rows', { body: [] }), []);
});
