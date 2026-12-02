# Meta Ads workflows for n8n

Import either JSON file with **Import from File** in n8n. The templates are inactive and use only built-in nodes. Each has a daily UTC schedule and a manual trigger. Open **Configure** first to edit the example scope and destination settings.

For each Apify HTTP node (**Start Actor**, **Get Run Status**, and **Read Dataset**), select the same HTTP Bearer Auth credential with your Apify API token. The templates poll one run until completion, read only successful run datasets, and set an example event spending cap of $0.25 and Actor timeout of 240 seconds. Adjust caps and terms before activating. The spending cap covers Actor events; check any other charges on your plan.

## [New competitor creatives → Slack and Notion](meta-ads-competitor-spy-slack-notion.json)

1. Set the advertiser list, country, Slack channel ID, Notion **data source ID**, and Notion title property name (default `Name`) in **Configure**.
2. In **Create Notion Pages**, select a Bearer Auth credential for a Notion integration shared with that data source and allowed to insert content. In **Send Slack Alerts**, select a separate Bearer Auth credential for a Slack bot with `chat:write` and access to the channel.
3. Run with a small watchlist against test destinations, then activate for daily delivery at 08:00 UTC.

The template reads a capped snapshot from Meta Ad Monitor with `trackChanges: false` so delivery can be retried from a later snapshot. The first successful scheduled run delivers the snapshot as a baseline. Future runs skip Ad Library IDs already delivered, using n8n workflow static data. Each new ID has copy, a source link, and landing, image, or video URLs when provided. This detects new IDs within the returned window; a small cap or a long interval can miss ads between snapshots.

Use one scheduled execution at a time. Manual executions send to the configured destinations but do not persist workflow static data, so use test destinations. IDs are recorded after both destinations acknowledge the batch. If only part of the batch succeeds and you retry, some messages or pages may appear twice. For high-volume or overlapping executions, use a persistent store keyed by ad ID and destination. Resetting the saved IDs starts a new baseline.

## [Active advertiser leads → Sheets and optional CRM](meta-ads-advertiser-leads-sheets.json)

1. Set the search terms, country, and cap in **Configure**. The Actor returns advertisers with a public business contact; the workflow exports company and ad data only.
2. Create a blank sheet with these headers in row 1, in this order:

   `pageId, advertiser, activeAds, adLandingUrl, website, pageUrl, adLibraryUrl, country, searchQuery, scrapedAt`

3. In **Append or Update Advertisers**, select your Google Sheets credential, document and tab. Keep `pageId` as the matching column and use raw cell input. If required, refresh the node's column mapping after selecting the tab.
4. To send leads to a CRM too, set `sendToCrm` and an HTTPS `crmWebhookUrl` in **Configure**, and select the CRM's Bearer Auth credential in **Send to CRM**. Keep authentication out of the webhook URL. Implement an upsert by `pageId` in the receiver because later runs can send the same advertiser again.
5. Run against a test sheet, then activate for daily delivery at 09:00 UTC.

The workflow appends new page IDs and updates known ones. It keeps `adLandingUrl` (the ad destination) separate from `website` (the business website); either may be empty. It excludes phone numbers and email addresses from both destinations.
