# Switch from Curious Coder Facebook Ad Library Scraper

Source: [curious_coder/facebook-ads-library-scraper input schema](https://apify.com/curious_coder/facebook-ads-library-scraper/input-schema). Target: [deepmine/meta-ad-library input schema](https://apify.com/deepmine/meta-ad-library/input-schema). In the source JSON, the `scrapePageAds.*` keys are literal strings containing dots.

## Before

```json
{
  "urls": [{"url": "https://www.facebook.com/Gymshark/"}],
  "limitPerSource": 25,
  "scrapeAdDetails": true,
  "scrapePageAds.countryCode": "GB",
  "scrapePageAds.activeStatus": "active",
  "scrapePageAds.sortBy": "most_recent",
  "scrapePageAds.period": ""
}
```

## After

```json
{
  "startUrls": ["https://www.facebook.com/Gymshark/"],
  "maxAdsPerQuery": 25,
  "activeStatus": "active",
  "sortBy": "recent",
  "includeAdDetails": true,
  "country": "GB"
}
```

```sh
node migrations/convert_input.mjs curious-coder-ads saved-input.json
```

| Source | Conversion |
| --- | --- |
| `urls[].url` | `startUrls[]`; retain the original URL and its search parameters. |
| `limitPerSource` | `maxAdsPerQuery`. When omitted, the converter sets 200 and prints a review note. Compare results near the limit; the source schema allows some overshoot. |
| `scrapePageAds.countryCode`, `scrapePageAds.activeStatus` | `country` (default `ALL`), `activeStatus` (default `all`). A filter inside an Ad Library URL can override these fields. |
| `scrapePageAds.sortBy`, `scrapeAdDetails` | `sortBy`, `includeAdDetails`. A recognized descending sort in an Ad Library URL takes precedence. Split mixed sort orders into separate inputs. |
| `count`, nonempty `scrapePageAds.period`, custom `proxy` | The converter stops. A global count is different from a per-source cap. For a rolling period, decide your date boundary and set `dateFrom` and `dateTo` for each run. A day-level date cannot express an exact rolling 24 hours. Review custom proxy settings separately. |
| `runTag` | Attach the tag in your export step; the converter prints a review note. |

Only public Facebook Page and Ad Library URLs are accepted by the converter. Replace share links with the original Page or Ad Library URL. Compare a small set of IDs and any detail fields your export depends on before switching.

At Free tier, 1,000 base ad events are **$0.75** on Curious Coder, **$0.55** on DeepMine, and **$5.80** on Apify's Facebook Ads Library Scraper. Curious Coder also lists a memory-based start event. See [all tiers and billing details](README.md#published-event-prices).
