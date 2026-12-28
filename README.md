# Car Hunter Intel

A free, permission-aware used-car listing monitor for Cairo and Giza.

## Current implementation

- GitHub Actions schedule: every 15 minutes, plus manual dispatch.
- RSS/Atom feed reader with duplicate detection.
- New-listing and lower-price-change detection.
- Cairo/Giza text filter, configurable in `sources.json`.
- Listing history committed to this repository.
- Optional Telegram alerts through repository Actions secrets.
- Facebook Marketplace is intentionally excluded.
- No paid APIs, paid scraping services, login automation, CAPTCHA bypass, or anti-bot circumvention.

## Free discovery sources

See [`sources.catalog.json`](./sources.catalog.json) for the current free-source register, including manual search links and each source's automation permission status. AutoRadar is listed as a manual link-out search tool only; it is not treated as a licensed data feed. Marketplace pages remain manual-only until the publisher explicitly authorizes automated access or supplies an official feed/API.

## Important: no live sources are connected yet

`sources.json` currently has an empty `feeds` array. The scheduler is installed, but it will not discover cars until a publisher provides an RSS/Atom feed and explicitly authorizes automated use, or grants a data license/API. A public webpage or a permissive robots.txt alone is not treated as permission to aggregate marketplace listings.

To add a feed, add an entry like this only after permission is confirmed:

```json
{
  "name": "Publisher name",
  "url": "https://publisher.example/cars.rss",
  "authorized": true
}
```

## Telegram configuration

In GitHub: Settings → Secrets and variables → Actions → New repository secret.

Add:
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

Do not commit bot tokens or chat credentials. Until both secrets are set, the monitor can run but it will not send Telegram messages.

## Scope and limitations

- Target geography: Cairo and Giza.
- Facebook Marketplace: manual browsing only.
- The monitor currently reads authorized RSS/Atom feeds; it does not crawl search pages.
- The first run establishes a baseline. New listing alerts are available after baseline creation; price reductions are detected when the feed exposes a parseable EGP amount.
- Location filtering is based on configured location terms in the feed title/description. Entries without Cairo/Giza text are skipped.
- Paint status is not yet extracted by the feed parser.
- Asking prices are not completed-sale prices. Do not label a car a verified bargain without sufficient reliable comparables.
