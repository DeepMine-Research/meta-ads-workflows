# Switch from Apify Facebook Ads Library Scraper

Source: [apify/facebook-ads-scraper input schema](https://apify.com/apify/facebook-ads-scraper/input-schema). Target: [deepmine/meta-ad-library input schema](https://apify.com/deepmine/meta-ad-library/input-schema). The example keeps the original Meta Ad Library link and switches the top-level options.

## Before

```json
{
  "startUrls": [
    {"url": "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=US&q=running%20shoes&search_type=keyword_unordered"}
  ],
  "resultsLimit": 25,
  "activeStatus": "active",
  "sorting": "relevancy_monthly_grouped",
  "isDetailsPerAd": true,
  "includeAboutPage": false,
  "onlyAdsNewerThan": "2026-11-01",
  "onlyAdsOlderThan": "2026-11-30",
  "enrichWithEcommerceData": false
}
```

## After

```json
{
  "startUrls": [
    "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=US&q=running%20shoes&search_type=keyword_unordered"
  ],
  "maxAdsPerQuery": 25,
  "activeStatus": "active",
  "sortBy": "recent",
  "includeAdDetails": true,
  "includeAboutPage": false,
  "dateFrom": "2026-11-01",
  "dateTo": "2026-11-30"
}
```

```sh
python3 migrations/convert_input.py apify-facebook-ads saved-input.json
```

| Source | Conversion |
| --- | --- |
| `startUrls[].url` | `startUrls[]`. Facebook Page and Ad Library URLs are preserved. URL filters such as country and status can override the corresponding Actor fields. |
| `resultsLimit` | `maxAdsPerQuery`. When omitted, the converter sets 200 and prints a review note. |
| `activeStatus` | `active` or `inactive` is retained; an empty or omitted value maps to `all`. |
| `sorting` | Impressions maps to `impressions`; monthly grouped relevance maps to `recent`. An empty or omitted value uses the target's impressions sort. A recognized descending sort in an Ad Library URL takes precedence. Split mixed sort orders into separate inputs. |
| `onlyAdsNewerThan`, `onlyAdsOlderThan` | `dateFrom`, `dateTo` for absolute dates. Resolve a relative value into an absolute date before converting; automate that separately if it should roll with each run. |
| `isDetailsPerAd`, `includeAboutPage` | `includeAdDetails`, `includeAboutPage`. Check the extra fields you use in a small sample, especially regional reach. |
| `onlyTotal: true`, `enrichWithEcommerceData: true` | The converter stops. For count-only, check the target Actor's run summary rather than expecting dataset rows. Product URL enrichment and advertiser site information have different outputs; map those separately if needed. |

If existing consumers use `adArchiveID`, compare it with the target's `adArchiveId`. Keep the ID as text and verify any nested creative fields your code reads.

At Free tier, 1,000 base ad events are **$5.80** on Apify and **$0.55** on DeepMine. At Bronze, the same event count is **$5.00** and **$0.45**, respectively. These amounts exclude optional commerce enrichment. See [all tiers and billing details](README.md#published-event-prices).
