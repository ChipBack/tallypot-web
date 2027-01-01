# ChipBack web

> **Looking for the whole project?** All of ChipBack's code is together in
> [ChipBack/chipback](https://github.com/ChipBack/chipback). Start there.
> This repository has the pull requests and issues for the web app, and the live app is deployed from it.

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
with `/relay` at the end. `NEXT_PUBLIC_BACKEND_URL` is the same address without
`/relay`. It can stay blank, but then nobody can turn on alerts or see history and names.

Use `localhost`, not `127.0.0.1`: a passkey only works on the exact site it was
made on. The same goes for the live address, so changing it later locks everyone
out of their wallet.

## What works

- Create a wallet with a passkey, sign out, and sign in again
- See the balance or hide it, copy the address and get test money
- Send test XLM to another address
- See your groups, create one with 3 to 5 officers, and copy an invite for it
- As an officer: add up to 20 members at once, pick which officers also become members,
  start a collection, and replace another officer once a second one approves
- Type your name in a group, after creating it or once you are added. Names then show
  first, with the address beside or under them
- Make an invite link, so that people type their name and an officer adds them without
  copying addresses. **My groups** also takes a pasted invite, for the app on an iPhone's
  Home Screen, which cannot open links from Safari
- Open a collection by its number: see the progress, the officers and who has paid,
  pay in, and refund anyone who paid if the target was missed
- Ask for a payout, approve someone else's, and cancel your own
- While an approved payout waits, take your share back with **Chip back**. After the
  wait, anyone can press **Send payment**
- When chip backs take a collection below its target, it closes for good: no more payments
  or payouts, and everyone still in can get an equal share of what is left.
- Turn on alerts after paying, or later from **Menu > Alerts**, to hear about a payout in
  time to chip back
- See the money you paid, sent and got on the home page and under **History**, and what
  everyone did under **Activity** on a group or collection page

Nobody pays a network fee. Everything on the group and collection pages except
**Activity** and names is read from the contract, so they work without the backend. The contract cannot list a
group's collections or a collection's payouts, so the app reads the newest 1,000 of
the whole contract and keeps the ones that belong. Older ones would be missing from
the list, but never the approved payout, because the collection holds its number.

**My groups** also looks through the newest 1,000 groups. If the contract ever has more,
it asks the backend at `NEXT_PUBLIC_BACKEND_URL` for older ones. If that does not work,
the page says that the list is incomplete.

A wallet opens anywhere its passkey is: another browser, another phone, or an iPhone's
Home Screen. The wallet's address comes from the passkey, so a browser that has never seen
it can look up how the wallet was created: on the network for the first 7 days, and in a
public index after that. Smart Account Kit then checks the answer before it opens anything.

## The look

`src/app/globals.css` holds the colours, glass and glow. Screens use those names, never raw
colours. Red is the brand, so it never means that something went wrong: errors have an
icon, an outline and their own tone, warnings are amber, and money in is green.

A collection is drawn as a chip (`src/components/ui/chip-ring.tsx`). Each part is one
payment, up to 36, and a share that was taken back stands outside the ring.

### The splash

Opening or reloading the app at its start page plays a 3D scene of about 3 seconds. So does
coming back to that page after 5 minutes away. A tap or any key skips it. The app loads underneath meanwhile.

- `src/components/splash/gate.ts` decides before the first paint. There is no splash for
  links to other pages, where time can matter, or for people who prefer less motion
- three.js draws it in a worker, so slow graphics cannot hold up the app.
  `scripts/build-splash.ts` bundles the splash on its own, so it loads beside the app and
  not after it. three.js is only downloaded when the splash shows
- If the scene is not ready 5 seconds after the splash appears, `src/app/splash.css` shows a
  still instead. A browser without WebGL there gets it right away

## History

**History** and **Activity** come from the backend, which reads the contract's events and
keeps a record of XLM sent through its relay. **History** is one list for the wallet. It
leaves out rows in another token, because anyone can make a worthless one and send it to
somebody. For **Send money** it shows the other wallet's short address, with a name if
one of the groups this device has a code for knows it. If several do, it always takes the one
from the group with the lowest number. The list does not wait for names.

Test money does not go through the relay, so the page says that it is not listed. The page
also says that older entries can be missing: the backend's README explains when its records
have gaps. Money sent with another app never shows.

## When a payment gets stuck

If the fee service does not answer, the app cannot tell at first whether a call was sent. Its
error `RELAY_UNAVAILABLE` does not say either. The code in `src/lib/calls` follows these rules:

- **Nobody may pay twice.** The app says that nothing was sent only when that is certain:
  the relay refused the call before sending it, or the signature expired unused
- After 25 seconds it says that it does not know yet, and by when it will. The person can
  close that. A signature is valid for 30 ledgers, about 2.5 minutes, so the answer is
  certain about 3 minutes after they confirmed
- Until then the call stays on record on the device, and the same one is not sent again. No
  other **Send money** is sent either, because nothing on the network would stop a second one.
  The app first says how the earlier one ended. Another device does not know about it, so the
  message says to wait there too
- Nobody signs a refund or **Send payment** on a payout. Those have no such limit, so the app
  looks for 5 minutes. The contract does each of them only once, so trying again is safe

## Names and invite links

The backend keeps the names and the invite codes; its README describes both. The code in
`src/lib/names` and `src/components/names` follows these rules:

- **Nobody checks a name.** Anyone with the link can type any name, for any address, and two
  people can type the same one. So a name comes first, but never without its address. Where
  money or rights are at stake the whole address stays, and the name says that it is
  unchecked. Names that look the same in one group get a warning
- **The link is not needed.** An officer or member without the code can get it with their
  passkey, in the card that asks for their name on the group page. If saving the name then
  fails, trying again does not ask for the passkey
- **The code stays private.** It is in the link after the `#`, which browsers do not send to
  servers. The app takes it out of the address bar, keeps it on the device, and sends it only
  to the backend. If an old link is opened later, the app goes back to the code that works
- **People prove who they are** to get the code. Only officers can replace it or remove a
  name. Their passkey signs a transfer of 0 XLM to themselves. That goes to the backend, which only checks
  it, and never to the relay
- **Nothing waits for names.** If the backend is away or the code was replaced, the pages show
  addresses, as they do for people outside the group

## Payout alerts

Alerts use Web Push. The backend sends them, and `public/sw.js` shows them and opens the
collection when tapped. That file does nothing else: the app has no offline mode. The
backend's README describes the messages and how to set up its key.

Alerts are for one wallet on one device at a time:

- Signing out turns them off, and the menu says so first. If neither the browser nor the
  backend can stop them, the person stays signed in and is told
- Wallets close by themselves after 7 days, but alerts stay on, because a payout can still
  come. The sign-in screen then names the wallet and links to **Alerts** to change it
- Another wallet on the same device sees whose alerts come here, and can take over

The browser can replace a subscription, and the backend can lose it or change its key, so
the app checks and repairs alerts each time a wallet opens.

On an iPhone or iPad, alerts need iOS 16.4 and ChipBack on the Home Screen, which has its
own storage. A wallet made in Safari may not open there (see "What works"), so
people who want alerts on an iPhone should add ChipBack to the Home Screen before they
create a wallet.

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
- refund a payment after a missed target, send money to another wallet, and find it in
  both histories

It checks each transaction on Horizon and each balance on the network. It takes
about 10 minutes and spends test money, so CI does not run it.

You need Chrome, the [Stellar CLI](https://developers.stellar.org/docs/tools/cli),
the app and relay running, and a CLI identity with test money. That identity creates
the group and is its third officer and member.

```sh
OFFICER=my-identity pnpm test:browser
```

Set `SCREENSHOTS=some-folder` to save every screen at phone and desktop size.

### Check the group screens

This works the same way, with three officers, a member and a new officer. In about 5
minutes they create a group, add 23 members, start a collection and replace an officer.
It checks with the contract that the old officer has lost their rights. Then the new
officer approves a payout and the member chips back. All of it goes through the app, and
the CLI identity only reads.

```sh
OFFICER=my-identity pnpm test:groups
```

### Check names and invite links

Two officers save their names without a link. A new person joins with the link, is added and
pays. Others type the same name and names that try to break the page. The member then gets the
names on a new phone with the passkey alone, and sends money to see a name in the history. The
check also replaces the link, removes a name, and looks at what people without a working link
see. It takes about 8 minutes. The
backend needs its database and must use the same contract.

```sh
OFFICER=my-identity pnpm test:names
```

### Check signing in on another device

This creates a wallet, copies its passkey to a browser that has never seen it, and signs in
there. It then sends money from that browser. It takes about two minutes.

```sh
OFFICER=my-identity pnpm test:sign-in
```

### Check a stuck payment

This answers for the fee service: with an error, with silence, with a lost reply, and with a
call that only goes through after the person closed the page. It checks what people see and
that no money moves twice. It takes about 5 minutes.

```sh
OFFICER=my-identity pnpm test:stuck
```

### Check closing a collection

Three members reach a target, two officers approve taking all of it, and one member chips
back. That closes the collection, so the officers cannot ask again and the others get their
money back from the backend. It then does the same after some of the money was spent. It
takes about 6 minutes. The backend needs its database and relayer key, and must use the
same contract.

```sh
OFFICER=my-identity pnpm test:closing
```

### Check the alerts

A member pays, turns on alerts and gets two real ones through Google's push service: when a
payout is approved and before its wait ends. Then the member chips back and signs out. It
takes about 4 minutes. The backend also needs its database and alerts key.

```sh
OFFICER=my-identity pnpm test:alerts
```

It cannot tap a notification or test a phone, so try those by hand after changing alerts.

## License

[MIT](LICENSE)
