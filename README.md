# Car Hunter Intel

Free, permission-aware used-car listing monitor for Cairo and Giza.

- Target cadence: every 15 minutes via GitHub Actions.
- Facebook Marketplace is excluded from automated sourcing.
- Only public feeds with explicit permission for automated access may be configured.
- No paid APIs or scraping services.

## Current status
No authorized listing feeds are configured yet, so automated discovery and Telegram alerts are not active.

## Telegram
Configure `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as repository Actions secrets after the monitor workflow is installed. Never commit credentials.

## Valuation
Asking prices are not completed-sale prices. Only assign a bargain verdict when sufficient comparable data exists.
