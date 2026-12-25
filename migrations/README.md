# Migrate a Meta Ads Library search

Save your existing Actor's input as JSON and convert it with Python 3.9+ or Node.js 18+. Both converters run locally without dependencies and write a ready-to-paste `deepmine/meta-ad-library` input to standard output. Review notes appear on standard error. Use `-` in place of the filename to read from standard input.

| Source | Guide |
| --- | --- |
| `apify/facebook-ads-scraper` | [Apify Facebook Ads Library Scraper](from-apify-facebook-ads.md) |
| `curious_coder/facebook-ads-library-scraper` | [Curious Coder Facebook Ad Library Scraper](from-curious-coder-ads.md) |

```sh
python3 migrations/convert_input.py apify-facebook-ads input.json
node migrations/convert_input.mjs curious-coder-ads input.json
```

Save the result and paste it into the [target Actor input form](https://apify.com/deepmine/meta-ad-library/input-schema), or send it through the [Apify API](https://docs.apify.com/api/v2/actors-runs-post). If you switch an existing scheduled task, update both the Actor and the input. Review the dataset mapping before switching any dashboards.

1. Compare a small, fixed sample with the same country, date range, search URL, and status.
2. Match rows by Ad Library ID. Compare copy, landing pages, and video or carousel fields you use.
3. For fields that are missing or regional, separate unavailable data from a format change. Review actual billed events for the same scope.
4. Verify the downstream export before changing your scheduled job.

## Published event prices

USD per 1,000 delivered ads as checked December 24, 2026. These are base ad prices for the same number of delivered ads; actual coverage and other billed events can differ. Platinum and Diamond prices of other Actors were last read on December 2, 2026, so check their pricing pages for those plans. Check the linked listings for current terms.

| Apify tier | [DeepMine Meta Ad Library](https://apify.com/deepmine/meta-ad-library/pricing) | [Apify Facebook Ads Library Scraper](https://apify.com/apify/facebook-ads-scraper/pricing) | [Curious Coder](https://apify.com/curious_coder/facebook-ads-library-scraper/pricing) |
| --- | ---: | ---: | ---: |
| Free | $0.13 | $5.80 | $0.75 |
| Bronze | $0.13 | $5.00 | $0.75 |
| Silver | $0.11 | $4.20 | $0.75 |
| Gold | $0.10 | $3.40 | $0.75 |
| Platinum | $0.10 | $2.10 | $0.75 |
| Diamond | $0.10 | $1.00 | $0.75 |

Curious Coder also lists a $0.00005 start event, charged once per GB of Actor memory with at least one event. The other two listings did not declare a start event. Apify's optional commerce enrichment charges separately per product URL, including multiple URLs from one ad. At the Free tier this adds $5.70 per 1,000 product URLs. Advertiser lead rows are a different billing unit and are outside this comparison.
