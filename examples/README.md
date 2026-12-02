# API quickstarts

The Python and Node.js examples use the standard library and the same [sample input](meta-ads-input.json). They print that input by default, so you can inspect it without an account or network access.

```sh
python3 examples/meta_ads.py
node examples/meta-ads.mjs
```

To intentionally make a live request, set `APIFY_TOKEN` in your shell with a token from [Apify Console](https://console.apify.com/settings/integrations), then add `--run` to either command. The examples call `deepmine/meta-ad-library` and print the resulting JSON array. The sample requests at most 10 ads from one keyword, with a 120-second Actor timeout and a $0.10 event charge cap. The Actor can return fewer records. Check your plan for any other usage costs.

For a larger job, use the [asynchronous run API](https://docs.apify.com/api/v2/actors-runs-post), wait for `SUCCEEDED`, then paginate with the run's `defaultDatasetId`. If a synchronous request times out or disconnects, check your Console before starting a duplicate run. Keep the input file free of credentials; the examples send authentication in the request header.
