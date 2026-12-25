# Meta Ads Library workflows

## Switch from Apify's Facebook Ads Scraper in 10 seconds

**From $0.10/1K Meta ads, all-in, $0 start, no login. 34x cheaper than the most used Facebook ads library scraper on Apify.** Across the three jobs below the gap is 9x to 34x. For the first row, change one Actor ID and keep your input:

```diff
- run = client.actor("apify/facebook-ads-scraper").call(run_input=run_input)
+ run = client.actor("deepmine/meta-ad-library").call(run_input=run_input)
```

| Job | You use today | Preternix Actor | Starter | Business | Cheaper |
| --- | --- | --- | ---: | ---: | ---: |
| Ad Library search | `apify/facebook-ads-scraper` | [`deepmine/meta-ad-library`](https://apify.com/deepmine/meta-ad-library) | $5.00 to **$0.13** | $3.40 to **$0.10** | **34x** |
| Watching known advertisers | `apify/facebook-ads-scraper` | [`deepmine/meta-ad-monitor`](https://apify.com/deepmine/meta-ad-monitor) | $5.00 to **$0.49** | $3.40 to **$0.37** | **9x** |
| Video ads with video links | `apify/facebook-ads-scraper` | [`deepmine/facebook-video-ads`](https://apify.com/deepmine/facebook-video-ads) | $5.00 to **$0.45** | $3.40 to **$0.34** | **10x** |

USD per 1,000 results, Apify Store list prices checked December 24, 2026. "Cheaper" is the smallest gap over the Free, Starter, Scale and Business plans, rounded down. Start fees and add-ons of the other Actors are left out.

**Input mapping, first row:** `startUrls`, `resultsLimit`, `isDetailsPerAd`, `activeStatus`, `sorting` and the date filters are read as they are. Ad details are in the price. Not offered: product prices from the advertiser's store.

What you pay on each plan, with a $0 start fee:

| Preternix price per 1,000 | Free | Starter | Scale | Business |
| --- | ---: | ---: | ---: | ---: |
| `deepmine/meta-ad-library` (ads) | $0.13 | $0.13 | $0.11 | $0.10 |
| `deepmine/meta-ad-monitor` (ads) | $0.49 | $0.49 | $0.42 | $0.37 |
| `deepmine/facebook-video-ads` (ads) | $0.45 | $0.45 | $0.39 | $0.34 |

You need an Apify account and token to run the Actors. The other rows can use different field names, so check the [input guides](migrations/README.md) before you switch them.

**Ready to import:** [n8n](https://github.com/Preternix/apify-n8n-templates/blob/main/drop-in/n8n/meta-ads.json), [Make](https://github.com/Preternix/apify-n8n-templates/blob/main/drop-in/make/meta-ads.json) and [MCP](https://github.com/Preternix/apify-n8n-templates/blob/main/drop-in/mcp/meta-ads.json) files for this job, the [switch guide](https://preternix.com/switch/facebook-meta/) on [preternix.com](https://preternix.com), or [all templates](https://preternix.com/templates/).

Move a saved Ads Library search, watch competitors' creatives, or send advertiser leads to your team. This kit uses public Meta Ads Library data through DeepMine Actors on Apify. It includes local migration tools, two n8n templates, API quickstarts, and an MCP setup.

| I want to | Use |
| --- | --- |
| Switch an existing Ads Library search | [Migration guides and converters](migrations/README.md) |
| Watch for new creatives or export advertiser leads | [n8n templates and setup](n8n/README.md) |
| Read ad rows from Python or Node.js | [API quickstarts](examples/README.md) |
| Use Meta Ads tools from an agent | [MCP setup](mcp/README.md) and [Claude skill](.claude/skills/preternix-meta-ads/SKILL.md) |

> **Running 100k+ rows a month?** Email [enterprise@preternix.com](mailto:enterprise@preternix.com) for a free 1,000-row side-by-side test and a Business plan cost projection.

### Switch from Curious Coder in 10 seconds

Change the Actor ID the same way. The last column says what happens to a saved input.

<!-- price-sync: ignore -->
| Job | You use today | Change to | Starter | Business | Cheaper | Your input |
| --- | --- | --- | ---: | ---: | ---: | --- |
| Meta Ad Library ads | `curious_coder/facebook-ads-library-scraper` | [`deepmine/meta-ad-library`](https://apify.com/deepmine/meta-ad-library) | $0.75 to **$0.13** | $0.75 to **$0.10** | **5x** | `urls`, `count` and `limitPerSource` are read as they are |

USD per 1,000 results, Apify Store list prices checked December 24, 2026. "Cheaper" is the smallest gap over the Free, Starter, Scale and Business plans, rounded down. Start fees and add-ons of the other Actors are left out. Compare a small run with the columns your code reads before you move a schedule.

## Copy-paste quickstart

<!-- price-sync: actor=deepmine/meta-ad-library -->
**Price, checked December 24, 2026:** [Meta Ad Library](https://apify.com/deepmine/meta-ad-library) costs $0.13 on Free and $0.10 on Business per 1,000 ads, with no start fee.

Each snippet runs it by its permanent Actor ID, `wzZZyjZ3cBiGxpCix`, which stays the same even if the Actor is renamed. `maxTotalChargeUsd` stops the run at $0.05, well above what this small test costs.

Copy your `APIFY_TOKEN` from the [Apify integrations settings](https://console.apify.com/settings/integrations) first.

**Python** (`pip install "apify-client>=2.5"`)

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])
run = client.actor("wzZZyjZ3cBiGxpCix").call(  # Meta Ad Library
    run_input={
        "searchQueries": ["protein powder"],
        "country": "US",
        "maxAdsPerQuery": 10,
    },
    max_total_charge_usd=Decimal("0.05"),
)
if not isinstance(run, dict):  # apify-client 3 returns an object
    run = {"defaultDatasetId": run.default_dataset_id}
for item in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(item)
```

**Node.js or TypeScript** (`npm install apify-client`, save as `quickstart.mjs` or `quickstart.mts`)

```typescript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
const run = await client.actor('wzZZyjZ3cBiGxpCix').call( // Meta Ad Library
  {
    searchQueries: ['protein powder'],
    country: 'US',
    maxAdsPerQuery: 10,
  },
  { maxTotalChargeUsd: 0.05 },
);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
console.log(items);
```

**cURL** (waits for the run, then prints the dataset as JSON)

```bash
curl -sS -X POST "https://api.apify.com/v2/acts/wzZZyjZ3cBiGxpCix/run-sync-get-dataset-items?maxTotalChargeUsd=0.05" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"searchQueries":["protein powder"],"country":"US","maxAdsPerQuery":10}'
```

**n8n** (copy the block, click the canvas, press Ctrl+V)

```json
{
  "nodes": [
    {
      "parameters": {
        "method": "POST",
        "url": "https://api.apify.com/v2/acts/wzZZyjZ3cBiGxpCix/run-sync-get-dataset-items?maxTotalChargeUsd=0.05",
        "authentication": "genericCredentialType",
        "genericAuthType": "httpBearerAuth",
        "sendBody": true,
        "specifyBody": "json",
        "jsonBody": "{\"searchQueries\":[\"protein powder\"],\"country\":\"US\",\"maxAdsPerQuery\":10}",
        "options": {
          "timeout": 310000
        }
      },
      "id": "c480ec3a-3ff1-5b08-96bd-c234ea5ce162",
      "name": "Meta Ad Library",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.2,
      "position": [
        0,
        0
      ]
    }
  ],
  "connections": {}
}
```

Open the node and create a **Bearer Auth** credential with your Apify token. Every result row becomes one n8n item.

**Make** (add the **HTTP** app, module **Make a request**)

| Setting | Value |
| --- | --- |
| URL | `https://api.apify.com/v2/acts/wzZZyjZ3cBiGxpCix/run-sync-get-dataset-items?maxTotalChargeUsd=0.05` |
| Method | `POST` |
| Header | Name `Authorization`, value `Bearer YOUR_APIFY_TOKEN` |
| Body type | `Raw`, content type `JSON (application/json)` |
| Request content | `{"searchQueries":["protein powder"],"country":"US","maxAdsPerQuery":10}` |
| Parse response | `Yes` |
| Timeout | `300` |

Add an **Iterator** on `Data` to get one bundle per row. The n8n node and the Make module wait up to 5 minutes. For longer runs, start the run with `/runs` and read its dataset when it has finished.

**Claude, Cursor and other MCP clients** (sign in to Apify when asked)

```json
{
  "mcpServers": {
    "apify-meta-ad-library": {
      "type": "http",
      "url": "https://mcp.apify.com/?tools=call-actor,deepmine/meta-ad-library"
    }
  }
}
```

`call-actor` is the tool that accepts a spend cap, so ask your assistant to cap the run at $0.05.

Ready inputs in [examples/presets](examples/presets), each checked against the Actor's input schema on December 24, 2026:

- [`quickstart.json`](examples/presets/quickstart.json): the input above, 10 active US ads for one keyword.
- [`advertiser-active-ads.json`](examples/presets/advertiser-active-ads.json): 25 active ads from one advertiser Page ID, with ad details.
- [`instagram-video-ads.json`](examples/presets/instagram-video-ads.json): 25 US video ads shown on Instagram for one keyword.

The same ID is on the Actor's **API** tab in Apify Console. The name `deepmine/meta-ad-library` works too (`deepmine~meta-ad-library` in REST URLs).

## Choose an Actor

Each row shows a starting point for the linked Actor's input form. Choose a country where applicable and start with a small result cap.

| Actor | Use it for | Starting inputs |
| --- | --- | --- |
| [deepmine/meta-ad-library](https://apify.com/deepmine/meta-ad-library/input-schema) | General keyword, advertiser, URL, or ad ID searches | `searchQueries`, `advertisers`, `startUrls`, or `adIds`; `maxAdsPerQuery` |
| [deepmine/meta-ad-monitor](https://apify.com/deepmine/meta-ad-monitor/input-schema) | Scheduled comparisons for known advertisers | `advertiserNames`, `maxAdsPerAdvertiser`, `trackChanges` |
| [deepmine/meta-ad-spy](https://apify.com/deepmine/meta-ad-spy/input-schema) | Competitor research with optional creative variants | `advertisers` or `searchQueries`; `includeVariants` |
| [deepmine/facebook-ad-leads](https://apify.com/deepmine/facebook-ad-leads/input-schema) | Active advertisers and public business contact leads | `searchQueries`, `minActiveAds`, `maxAdvertisers` |
| [deepmine/meta-ad-library](https://apify.com/deepmine/meta-ad-library/input-schema) | Monitor keywords, brand terms, or advertiser URLs for ads new since the last run | `advertisers` or `searchQueries`; `onlyNewAds: true` on a schedule |
| [deepmine/facebook-video-ads](https://apify.com/deepmine/facebook-video-ads/input-schema) | Video creatives and their source URLs | `searchQueries` or `advertisers`; `mediaType: "video"` |
| [deepmine/meta-ad-library](https://apify.com/deepmine/meta-ad-library/input-schema) | Instagram ads by keyword or advertiser profile | `searchQueries` or `advertisers` (Instagram @handles work); `publisherPlatforms: ["instagram"]` |

A country selects where the ad ran; it does not establish where the advertiser is based. Media, landing URLs, and transparency fields can be missing. Preserve the Ad Library ID as text, keep its source link, and treat a missing field as unknown. Media URLs may expire.

## Try the example locally

Run either command to print a small keyword search input. These commands do not call Apify.

```sh
python3 examples/meta_ads.py
node examples/meta-ads.mjs
```

Add `--run` only when you intend to start an Actor. The [quickstart](examples/README.md) explains credentials, the sample budget, and how to read the result.

## Test the kit

Use Python 3.9+ and Node.js 18+. The tests parse the kit's JSON, check both converters, compare their output with the checked input contract, and exercise both workflows against sample rows. They do not contact Apify or the workflow destinations.

```sh
python3 -m unittest discover -s tests
node --test tests/*.test.mjs
```

[MIT license](LICENSE)
