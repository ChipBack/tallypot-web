# ChipBack web

The web app for [ChipBack](https://github.com/ChipBack). Group collections on
Stellar.

> In development. Testnet only, with test money.

Screens and plan:
[ARCHITECTURE.md](https://github.com/ChipBack/tallypot-docs/blob/main/ARCHITECTURE.md).
Contract:
[tallypot-contracts](https://github.com/ChipBack/tallypot-contracts).

## Run it locally

You need Node 24 and pnpm 11.

```sh
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000. Signing up and paying also need the relay from
[tallypot-backend](https://github.com/ChipBack/tallypot-backend), which pays the
network fees. Run it on port 3001, or put its address in `NEXT_PUBLIC_RELAY_URL`
with `/relay` at the end. `NEXT_PUBLIC_BACKEND_URL` can stay blank for now.

Use `localhost`, not `127.0.0.1`: a passkey only works on the exact site it was
made on. The same goes for the live address, so changing it later locks everyone
out of their wallet.

## What works

- Create a wallet with a passkey, sign out, and sign in again
- See the balance, copy the address and get test money
- Open a collection by its number and pay into it, with no network fee

A wallet may only open in the browser that created it. To open it elsewhere, Smart
Account Kit needs a public index of wallets, and the testnet index currently
returns incomplete records for new ones.

## After a contract change

Put the new ID in `.env.example` and `.env.local`, then rewrite the TypeScript
client in `src/lib/contract`:

```sh
pnpm generate:contract
```

`pnpm test` then fails for any new contract error that has no message in
`src/lib/contract-errors.ts`.

## Check your work

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

CI runs the same checks on every pull request.

### Check a real payment

This opens the app in a headless Chrome with a virtual passkey, creates a wallet,
adds test money, joins the group, pays, and signs out and in again. It checks
that the balance fell by exactly the payment. It spends test money, so CI does
not run it.

You need Chrome, the [Stellar CLI](https://developers.stellar.org/docs/tools/cli),
the app and relay running, and a CLI identity that is an officer of the
collection's group.

```sh
COLLECTION_ID=4 OFFICER=my-officer pnpm test:payment
```
