# tallypot-web

The web app for [Tallypot](https://github.com/tallypot): all-or-nothing group
collections on Stellar.

> In development. Testnet only, with test money.

Screens and plan:
[ARCHITECTURE.md](https://github.com/tallypot/tallypot-docs/blob/main/ARCHITECTURE.md).
Contract:
[tallypot-contracts](https://github.com/tallypot/tallypot-contracts).

## Run it locally

You need Node 24 and pnpm 11.

```sh
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000. The contract ID and URLs in `.env.local` can stay
blank for now.

## Check your work

```sh
pnpm lint
pnpm typecheck
pnpm build
```

CI runs the same checks on every pull request.
