# Meta Ads Library workflows

Move a saved Ads Library search, watch competitors' creatives, or send advertiser leads to your team. This kit uses public Meta Ads Library data through DeepMine Actors on Apify. It includes local migration tools, two n8n templates, API quickstarts, and an MCP setup.

| I want to | Use |
| --- | --- |
| Switch an existing Ads Library search | [Migration guides and converters](migrations/README.md) |
| Watch for new creatives or export advertiser leads | [n8n templates and setup](n8n/README.md) |
| Read ad rows from Python or Node.js | [API quickstarts](examples/README.md) |
| Use Meta Ads tools from an agent | [MCP setup](mcp/README.md) and [Claude skill](.claude/skills/preternix-meta-ads/SKILL.md) |

## Choose an Actor

Each row shows a starting point for the linked Actor's input form. Choose a country where applicable and start with a small result cap.

| Actor | Use it for | Starting inputs |
| --- | --- | --- |
| [deepmine/meta-ad-library](https://apify.com/deepmine/meta-ad-library/input-schema) | General keyword, advertiser, URL, or ad ID searches | `searchQueries`, `advertisers`, `startUrls`, or `adIds`; `maxAdsPerQuery` |
| [deepmine/meta-ad-monitor](https://apify.com/deepmine/meta-ad-monitor/input-schema) | Scheduled comparisons for known advertisers | `advertiserNames`, `maxAdsPerAdvertiser`, `trackChanges` |
| [deepmine/meta-ad-spy](https://apify.com/deepmine/meta-ad-spy/input-schema) | Competitor research with optional creative variants | `advertisers` or `searchQueries`; `includeVariants` |
| [deepmine/facebook-ad-leads](https://apify.com/deepmine/facebook-ad-leads/input-schema) | Active advertisers and public business contact leads | `searchQueries`, `minActiveAds`, `maxAdvertisers` |
| [deepmine/facebook-ads-monitor](https://apify.com/deepmine/facebook-ads-monitor/input-schema) | Monitor a keyword or a list of advertiser URLs | `advertisers` or `searchQueries`; set `onlyNewAds` explicitly |
| [deepmine/facebook-video-ads](https://apify.com/deepmine/facebook-video-ads/input-schema) | Video creatives and their source URLs | `searchQueries` or `advertisers`; `mediaType: "video"` |
| [deepmine/instagram-ads-scraper](https://apify.com/deepmine/instagram-ads-scraper/input-schema) | Instagram ads by keyword or advertiser profile | `searchQueries` or `advertisers`; `maxAdsPerQuery` |
| [deepmine/meta-ad-saturation-tracker](https://apify.com/deepmine/meta-ad-saturation-tracker/input-schema) | Track activity around a category or keyword | `searchQueries`, `country`, `minDeltaWindowMinutes` |
| [deepmine/meta-brand-mention-monitor](https://apify.com/deepmine/meta-brand-mention-monitor/input-schema) | Track ads mentioning a brand or product | `brandTerms`, `country`, `trackChanges` |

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
