---
title: "What a publisher runs, hands over, and keeps"
description: "What a publisher runs under its own brand with Publira, what it can hand to an operator, and which decisions, accounts, and recurring costs stay with it."
---

Publira is open-source software for selling and distributing comics under your own brand. Like any software, it has to be installed and run by someone, who may or may not be you. This guide says who does what, what a web launch needs, what paid sales and an app add, and what to ask whoever will run it for you.

## Who does what

Three parties have a part in a Publira site. Most of the planning is knowing which of them a task belongs to.

### The publisher

You decide what is published and on what terms, and your staff do it from the tenant console, in a browser.

- The catalog: series, episodes, covers and page images, authors and their credits.
- The brand: the site's name, logo, and colors, its domain, and the terms of service and privacy policy readers agree to.
- The money: prices, the payment provider accounts that take the payments, refunds, and paying authors and taxes.
- The readers: their accounts, their comments, and their contact messages.
- The staff: who signs in to the console, as [a Tenant admin, an Editor, or an Auditor](./docs/operations/tenant-staff).

### The operator

The operator runs the install: the software and every service it depends on. The [deployment](./docs/deployments) and [operations](./docs/operations) guides are written for this role.

- Runs the software's processes, the PostgreSQL database, the object storage that holds every image, the cache, and the mail relay.
- Makes each publisher's domain reach the install, with its certificates and routing, once the domain's DNS points there.
- Creates your tenant, invites your first administrator, and is the one who can suspend or delete the tenant.
- Takes the backups, applies the upgrades, watches the health checks, and keeps the install's secrets.
- Sets what every publisher on the install shares, such as rate limits and how long expiring records are kept.

### The open-source project

The project is the public repository and the people who contribute to it.

- Publishes the software under the Apache License 2.0, with its documentation and the notes of every release.
- Releases fixes, security fixes included, for the newest minor release only, as [the release policy](./docs/deployments/releases) states.
- Is not your operator. This guide promises no hosted service and no support contract, and the license provides the software as it is, without warranty.

### One tenant on a shared install

One install can serve several publishers. Each is called a tenant, and each has a public site on its own domain and a console on a second address, where only its staff sign in.

Readers see your site, not the install. An account belongs to one tenant, so a reader who signs up on two publishers' sites has two separate accounts, and your console shows your catalog, your readers, and your sales alone.

What the tenants share is everything underneath: the servers, the database, the storage, the software release, and the operator. An upgrade, a backup, or an outage covers every tenant on the install at once.

The operator can be the publisher itself, a company it hires, or one party running an install for a group of publishers. A publisher with an install of its own is simply its only tenant.

## An example: one publisher, one outside operator

A small comics publisher has two editors and nobody who runs servers. It hires a company that already runs a Publira install for other publishers. The publisher owns the domain `publisher.example`.

1. The two agree in writing who owns which account and what happens if they part, using the questions below.
2. The publisher points `publisher.example` and `admin.publisher.example` at the operator's install. The first becomes the site readers visit, the second the console the staff sign in to.
3. The operator [creates the tenant](./docs/operations/tenants) with that domain, its default language, and the editor-in-chief's email address as the first administrator.
4. The editor-in-chief receives an invitation by email, sets a password within the 24 hours the link is valid, and signs in to the console. From then on the publisher invites its own staff.
5. The staff [set the site up](./docs/console/setup): the logo and colors, the terms of service and privacy policy, then the first series and its episodes. The site answers on its domain from the moment the tenant exists, so they finish before announcing it.
6. They announce the site. Readers sign up and read the free episodes.
7. Later the publisher opens a payment provider account in its own name and starts charging for episodes. Later still it publishes an app under its own store accounts.
8. All the while the operator takes backups and upgrades the install as releases come out, on the notice the two agreed.

## A web-only launch

Readers browse, sign up, and read in a browser, on a phone or a computer. This is the smallest launch, and paid sales and an app both build on it.

### People

- An operator, as described above.
- At least one Tenant admin on your staff, who holds the settings, the staff list, and everything about money.
- Editors, who enter series and episodes and moderate comments. In a small house the Tenant admin can do this too, since that role includes an Editor's.
- Whoever writes your terms of service and privacy policy. Publira publishes them as pages of the site and records which version each reader agreed to. It supplies no text for them.

### Accounts, domains, and files to prepare

- A domain for the site, registered in the publisher's name, and a second address for the console: `admin.` followed by the domain, unless you ask the operator for another.
- An email address for each member of staff, where invitations and password resets arrive.
- A logo and a browser icon for [the site's branding](./docs/console/setup/branding), as JPEG, PNG, or WebP files.
- A cover image for each series, at least 2400 × 3200 pixels.
- The pages of each episode, as image files, a ZIP of them, or an ePub.
- The text of your terms of service and privacy policy, in each language the site offers.

### Recurring costs

Every install needs [the services below](./docs/deployments/overview), and somebody is billed for each of them for as long as the site runs. On a shared install the operator pays them and charges you on terms of its own.

**Needed by every install**

- Hosting for the software's processes.
- A PostgreSQL database.
- S3-compatible object storage for the images.
- A Redis-compatible cache.
- An SMTP relay that sends the mail: sign-up confirmations, password resets, invitations.
- The domain's registration, and certificates for the site and the console.
- Somewhere apart from the install to keep the backups.
- The operator's fee, or the time of whoever operates it in-house.

**Optional**

- [A mail account of your own](./docs/console/setup/email), so the site's mail comes from your domain instead of the operator's address.
- [Sign-in with Apple or Google](./docs/console/sign-in), each of which needs an account with that company owned by the publisher.
- A search engine, OpenSearch or Elasticsearch, for results ranked by relevance. The built-in search needs nothing beyond the database.
- A CDN, or an address of their own for the images, when traffic calls for it.
- Google Analytics or Google Tag Manager, under a Google account of yours.

## Adding paid sales

Free episodes need none of this. To charge for an episode on your site you add a payment provider, and payments are taken through the account you hold with it. An app that sells only through the App Store and Google Play needs no provider.

- An account with at least one [payment provider](./docs/console/selling-episodes) in the publisher's name: Stripe, PAY.JP, PayPay, or Paidy. A Tenant admin enters its keys in the console.
- The provider's approval, fees, and payout schedule are the provider's terms, agreed between you and the provider.
- One currency for the whole site, chosen before the first sale. It cannot be changed once a purchase exists.
- Your [tax rate, legal name, and registration number](./docs/console/setup/settings), if receipts should state them. Prices are entered tax-inclusive, and Publira states the tax on receipts and statements. Paying it is yours to do.
- Someone who decides [refunds](./docs/console/selling-episodes). A Tenant admin makes them from the console.
- [Royalties](./docs/console/reports-and-royalties) are calculated, not paid. Each month closes into a statement of what each author is owed, which downloads as CSV. Paying the authors, and anything withheld from them, happens outside Publira.
- [Subscription plans](./docs/console/subscription-plans), if you want them, are billed on the web through Stripe.
- A test purchase with the provider's test keys before the live ones go in.

The operator hosts nothing new for sales, but the install matters more once money moves: the providers report payments to it, and most report refunds too, and a purchase made after the last backup is not in that backup.

## Adding a branded app

The app is for the same readers as your site, published under your name on the App Store and Google Play. It is built from the source for one tenant, so it takes accounts, a build, and a review that the website does not.

- The site already in service: the app reads everything from it.
- An Apple Developer Program membership and a Google Play Console developer account for the publisher. Both are paid and take time to approve, on Apple's and Google's terms.
- A Firebase project for [push notifications](./docs/mobile-app/push-notifications), which the publisher can own outright.
- Someone to [build and sign the app](./docs/mobile-app/building): the operator, or your own staff. The iOS build needs a Mac with Xcode.
- Two [identifiers the stores know the app by](./docs/mobile-app/app-manifest), chosen once. Once a store has a build under one it cannot be changed: a different identifier is a different app.
- [Store listings](./docs/mobile-app/store-submission): the name, description, and screenshots, the address of your privacy policy, the answers about what data the app collects, and a reader account the reviewers can sign in with.
- Each store reviews the app before readers can install it and decides by its own rules, including how an app may sell digital content.
- A choice of how the app sells: the site's checkout opened in the phone's browser, or the stores' in-app purchase, where the store charges the reader and keeps its commission. [In-app purchase](./docs/mobile-app/purchases-and-sign-in) adds each store's own agreements and payment setup, and a product in both stores for every price.
- A new build with every upgrade, for now. Until 1.0, an app built from an older release can stop working once the install is two releases past it, as [the release policy](./docs/deployments/releases) states.
- A domain that stays. The app is built for one address, so moving the site to another means building and submitting the app again.

## What to ask an operator

Ask before you sign, and keep the answers in writing. The questions are the same whether the operator is a company you hire or a colleague.

### Account ownership

- Whose name is the domain registered in, and who can change its DNS?
- Are the payment provider, Apple Developer, Google Play, Firebase, and sign-in provider accounts opened in the publisher's name?
- Who holds a Tenant admin account in our console, and does anyone at the operator hold one?
- Who can sign in as an operator of the install, and which of them can [suspend or delete our tenant](./docs/operations/tenants)?

### Credentials

- Where are the install's secret encryption keys kept, and are they kept apart from the database backups?
- Who holds the app's upload key, its passwords, and the app manifest, and do we have a copy?
- When one of our staff loses their two-step verification and no colleague can remove it, how do you check that the request really comes from them?
- What is [replaced](./docs/operations/security/rotating-secrets) when someone with access leaves your company or ours?

### Content and reader data

- Are we the only tenant on the install? If not, [what keeps our data apart](./docs/operations/security) from the others'?
- Which of your staff can see our readers' accounts, and where is what they do recorded?
- When a reader's complaint or a legal request reaches you instead of us, what do you do with it?

### Backups

- How often do you back up the database and the image storage, and where are the copies kept?
- When did you last restore a backup onto spare services and check it? [The backup guide](./docs/deployments/backup-and-restore) says to do that from time to time.
- A restore brings back nothing written after the backup, purchases included. How long can that gap be, and who looks for the affected buyers in the payment provider's records?

### Upgrades

- Which release does the install run, and how soon after a new one do you [upgrade](./docs/deployments/upgrading)? Only the newest minor release receives fixes.
- How much notice do we get, and is the site down during an upgrade?
- Who builds and submits the new version of our app after an upgrade?
- Do you run the images each release publishes, or a build you changed?

### Changing vendors

- If we leave, what do you hand over, in what form, and how soon?
- How long does our site stay up while we move?
- What do you erase afterwards, and when? Deleting a tenant erases everything the install keeps for it, and cannot be undone.

### What the documentation says moves

- **The software.** It is open source under the Apache License 2.0, each release publishes container images anyone can pull, and it is built to run on ordinary infrastructure rather than one cloud provider.
- **A whole install.** Its PostgreSQL database, its storage bucket, and its secret encryption keys, backed up as [the backup guide](./docs/deployments/backup-and-restore) describes, restore together into a working install on empty services. All three are needed.
- **Each reader's own data.** A reader can [download a copy](./docs/console/readers/accounts) of what the site keeps about them, as a ZIP of JSON files.
- **Your figures.** [Royalty statements](./docs/console/reports-and-royalties), [the purchases of a period](./docs/console/selling-episodes), and [revenue and audience reports](./docs/console/reports-and-royalties) download as CSV from the console.
- **Your catalog and purchases.** Your own systems can read them with an [API key](./docs/console/api-keys-and-webhooks), once the operator lets those systems reach the server: the admin API is not served through the install's public addresses.
- **A catalog coming in.** [Import from a ZIP](./docs/console/catalog/episodes) creates a series and its episodes from page images, and is meant for moving a catalog from another service.

### What somebody has to plan

None of these is a download. Each takes a decision, a person, and time.

- **Leaving a shared install.** The backup guide covers a whole install, with every tenant in it. The documentation describes no procedure that moves one tenant, with its readers and their purchases, to another install, so agree beforehand how that would be done.
- **Moving to another domain.** Readers and staff sign in again, staff passkeys tied to the console's address stop working, the app is built and submitted again, and the payment and sign-in providers need the new addresses, as [the tenants guide](./docs/operations/tenants) lists. All of this follows the domain rather than the operator, which is why its ownership comes first.
- **Store accounts and listings.** The app is listed under a developer account, with identifiers that can never be changed. If that account is not yours, getting the listing and its readers across is between you, the operator, and the store.
- **Payment provider accounts.** Refunds, reconciliation, and subscriptions keep going through the account that took the payment, so that account has to be yours from the start.
- **Stored credentials.** They move only together with the encryption keys. Without the keys, every payment, store, push, sign-in, and mail credential is entered again, and anyone who signs in with an authenticator app is refused at that step until it is removed from their account.
- **The address your mail comes from.** It is the operator's, unless you set up a mail account of your own.
- **The gap.** What readers and staff write after the last backup is not in it, so a move needs a moment at which the old site stops taking changes.
- **Your original files.** Keep your own copies of every cover and page image you upload, whatever the answers above.
