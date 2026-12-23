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
- Send test XLM to another address
- Open a collection by its number: see the progress, the officers and who has paid,
  pay in, and refund anyone who paid if the target was missed
- Ask for a payout, approve someone else's, and cancel your own
- While an approved payout waits, take your share back with **Chip back**. After the
  wait, anyone can press **Send payment**

Nobody pays a network fee. Everything on the collection page is read from the
contract, so it works without the backend's history. The contract cannot list
payouts, so the app reads the newest 1,000 of the whole contract and keeps the ones
that belong to the collection. An older payout would be missing from the list, but
never the approved one, because the collection holds its number.

Groups, members and collections are still created with the Stellar CLI.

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

### Check the whole app

This opens the app in a headless Chrome where two officers and two members each have
their own virtual passkey. They create wallets and then, on testnet:

- pay into collections, cancel a payout, and complete an honest one
- try to take the whole pot: a member chips back, and the payout fails
- refund a payment after a missed target, and send money out of a wallet

It checks each transaction on Horizon and each balance on the network. It takes
about 10 minutes and spends test money, so CI does not run it.

You need Chrome, the [Stellar CLI](https://developers.stellar.org/docs/tools/cli),
the app and relay running, and a CLI identity with test money. That identity creates
the group and is its third officer and member.

```sh
OFFICER=my-identity pnpm test:browser
```

Set `SCREENSHOTS=some-folder` to save every screen at phone and desktop size.
