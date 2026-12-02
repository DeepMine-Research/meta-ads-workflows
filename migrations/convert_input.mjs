#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const profiles = ['apify-facebook-ads', 'curious-coder-ads'];
const apifyKeys = 'startUrls resultsLimit activeStatus sorting onlyAdsNewerThan onlyAdsOlderThan isDetailsPerAd includeAboutPage onlyTotal enrichWithEcommerceData'.split(' ');
const curiousKeys = ['urls', 'limitPerSource', 'count', 'scrapeAdDetails', 'runTag', 'proxy',
  ...['activeStatus', 'sortBy', 'countryCode', 'period'].map(k => 'scrapePageAds.' + k)];
const sorts = {
  total_impressions: 'impressions', relevancy_monthly_grouped: 'recent',
  impressions_desc: 'impressions', most_recent: 'recent',
};
const facebook = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com',
  'business.facebook.com', 'mbasic.facebook.com', 'fb.com', 'www.fb.com']);
const notPages = new Set('ads events groups help login marketplace photo photos plugins posts reel reels share video videos watch'.split(' '));
const has = (data, key) => Object.hasOwn(data, key);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const fail = message => { throw new Error(message); };
const get = (data, key, fallback) => has(data, key) ? data[key] : fallback;

function mapped(value, key, choices) {
  if (typeof value !== 'string' || !has(choices, value)) fail(key + ' has an unsupported value');
  return choices[value];
}

function pagePath(path, params) {
  const pieces = path.replace(/^\/+|\/+$/gu, '').split('/');
  const first = pieces[0];
  const numeric = value => typeof value === 'string' && /^[0-9]+$/u.test(value) && !/\s/u.test(value);
  if (first === 'profile.php') return pieces.length === 1 && numeric(params.get('id'));
  if (['pages', 'people'].includes(first)) return pieces.length >= 2 && numeric(pieces.at(-1));
  return pieces.length === 1 && !notPages.has(first.toLowerCase())
    && /^(?=[A-Za-z0-9.\-]*[A-Za-z0-9])[A-Za-z0-9.\-]+$/u.test(first)
    && !first.toLowerCase().endsWith('.php');
}

function urlsAndOrder(rows, key, order) {
  if (!Array.isArray(rows) || rows.length === 0) fail(key + ' must contain at least one URL');
  const orders = new Set();
  const urls = rows.map(row => {
    if (!isObject(row) || !has(row, 'url') || Object.keys(row).length !== 1 || typeof row.url !== 'string') {
      fail(key + ' entries must be objects containing only a URL');
    }
    const original = row.url.match(/^https?:\/\/[A-Za-z.]+(\/[^?#]*)(?:[?#].*)?$/iu);
    if (!original || /[\s\\]/u.test(row.url)) {
      fail(key + ' must contain public Facebook URLs without credentials or ports');
    }
    let parts;
    try { parts = new URL(row.url); } catch { fail(key + ' must contain valid URLs'); }
    const originalPath = original[1];
    if (!facebook.has(parts.hostname) || !originalPath.replaceAll('/', '')) {
      fail(key + ' must contain Facebook Page or Ad Library URLs');
    }
    let thisOrder = order;
    if (originalPath.replace(/\/+$/u, '') === '/ads/library') {
      const adId = parts.searchParams.get('id') || '';
      const pageId = parts.searchParams.get('view_all_page_id') || '';
      if ((adId && /[^0-9]/u.test(adId))
          || !(adId || (/^[1-9]/u.test(pageId) && !/[^0-9]/u.test(pageId)) || parts.searchParams.get('q')?.trim())) {
        fail('Ad Library URLs must identify an ad, advertiser or keyword search');
      }
      const modes = parts.searchParams.getAll('sort_data[mode]');
      const directions = parts.searchParams.getAll('sort_data[direction]');
      if (modes.length > 1 || directions.length > 1 || directions.some(d => d !== 'desc')) {
        fail('Unsupported sort in Ad Library URL; use a descending sort');
      }
      if (modes.length) thisOrder = mapped(modes[0], 'Ad Library URL sort', sorts);
    } else if (!pagePath(originalPath, parts.searchParams)) {
      fail(key + ' must contain an original Facebook Page or Ad Library URL');
    }
    orders.add(thisOrder);
    return row.url;
  });
  if (orders.size !== 1) fail('URLs use different sorts; convert each sort group separately');
  return [urls, orders.values().next().value];
}

export function convert(profile, data) {
  if (!profiles.includes(profile)) fail('Unknown migration profile');
  if (!isObject(data)) fail('Input must be a JSON object');
  const apify = profile === 'apify-facebook-ads';
  if (Object.keys(data).some(k => !(apify ? apifyKeys : curiousKeys).includes(k))) {
    fail('Input includes unknown fields; consult the migration guide');
  }
  const fields = apify
    ? { isDetailsPerAd: 'includeAdDetails', includeAboutPage: 'includeAboutPage' }
    : { scrapeAdDetails: 'includeAdDetails' };
  for (const key of [...Object.keys(fields), ...(apify ? ['onlyTotal', 'enrichWithEcommerceData'] : [])]) {
    if (has(data, key) && typeof data[key] !== 'boolean') fail(key + ' must be a boolean');
  }
  if (data.onlyTotal || data.enrichWithEcommerceData) {
    fail('Count-only and commerce enrichment need a separate migration; see the guide');
  }
  if (!apify) {
    if (has(data, 'count') || get(data, 'scrapePageAds.period', '') !== '') {
      fail('Global counts and rolling periods need a separate migration; see the guide');
    }
    if (has(data, 'proxy') && (!isObject(data.proxy) || Object.keys(data.proxy).length)) {
      fail('Review custom proxy settings separately before switching');
    }
    if (has(data, 'runTag') && typeof data.runTag !== 'string') fail('runTag must be a string');
  }

  const notes = [];
  const limitKey = apify ? 'resultsLimit' : 'limitPerSource';
  const limit = get(data, limitKey, 200);
  if (!Number.isSafeInteger(limit) || limit < 1) fail(limitKey + ' must be a positive safe integer');
  if (!has(data, limitKey)) notes.push('No per-source limit was set; using 200. Review this cap before running.');
  const sortKey = apify ? 'sorting' : 'scrapePageAds.sortBy';
  const sortChoices = apify
    ? { '': 'impressions', total_impressions: 'impressions', relevancy_monthly_grouped: 'recent' }
    : { impressions_desc: 'impressions', most_recent: 'recent' };
  const order = mapped(get(data, sortKey, apify ? '' : 'impressions_desc'), sortKey, sortChoices);
  const urlKey = apify ? 'startUrls' : 'urls';
  const [urls, sortBy] = urlsAndOrder(data[urlKey], urlKey, order);
  const statusKey = apify ? 'activeStatus' : 'scrapePageAds.activeStatus';
  const statusChoices = { active: 'active', inactive: 'inactive', [apify ? '' : 'all']: 'all' };
  const status = mapped(get(data, statusKey, apify ? '' : 'all'), statusKey, statusChoices);
  const input = { startUrls: urls, maxAdsPerQuery: limit, activeStatus: status, sortBy };
  for (const [oldKey, newKey] of Object.entries(fields)) {
    if (has(data, oldKey)) input[newKey] = data[oldKey];
  }
  if (apify) {
    for (const [oldKey, newKey] of [['onlyAdsNewerThan', 'dateFrom'], ['onlyAdsOlderThan', 'dateTo']]) {
      if (!has(data, oldKey)) continue;
      const value = data[oldKey];
      if (typeof value !== 'string' || value.length !== 10 || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u.test(value)) {
        fail(oldKey + ' needs an absolute date (YYYY-MM-DD)');
      }
      const time = Date.parse(value + 'T00:00:00Z');
      if (!Number.isFinite(time) || value.startsWith('0000') || new Date(time).toISOString().slice(0, 10) !== value) {
        fail(oldKey + ' needs a valid calendar date');
      }
      input[newKey] = value;
    }
    if (input.dateFrom && input.dateTo && input.dateFrom > input.dateTo) {
      fail('Start date must not be later than end date');
    }
  } else {
    const key = 'scrapePageAds.countryCode';
    const country = get(data, key, 'ALL');
    if (typeof country !== 'string' || !/^(?:ALL|[A-Z]{2})$/u.test(country) || country.includes('\n')) {
      fail(key + ' must be ALL or an uppercase two-letter country code');
    }
    input.country = country;
    if (data.runTag) notes.push('runTag is not an Actor input here; attach it in your export step.');
  }
  return { input, notes };
}

function main([profile, path, ...rest]) {
  if (!profiles.includes(profile) || !path || rest.length) {
    fail('Usage: node migrations/convert_input.mjs <apify-facebook-ads|curious-coder-ads> <input.json|->');
  }
  let raw;
  try {
    raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(path === '-' ? 0 : path));
  } catch {
    fail('could not read input as UTF-8');
  }
  let data;
  try { data = JSON.parse(raw); } catch { fail('input is not valid JSON'); }
  const { input, notes } = convert(profile, data);
  for (const note of notes) console.error('Review: ' + note);
  console.log(JSON.stringify(input, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(process.argv.slice(2)); } catch (error) {
    console.error('Conversion failed: ' + error.message);
    process.exitCode = 2;
  }
}
