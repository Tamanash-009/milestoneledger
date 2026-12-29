<div align="center">
<img src="public/icon-192.png" alt="MilestoneLedger icon" width="80">

# MilestoneLedger
**Track the work and the payment.**  
A local-first freelancer milestone and receipt workbench.
</div>

**[Open the live demo](https://milestoneledger.vercel.app/)**

## Preview

![Fictional ₹20,000 ledger after a manually entered fictional advance](docs/02-receipt.png)

### More of the workspace

| Mobile workspace | First-run workspace | Correction history |
| --- | --- | --- |
| ![Phone-width milestone ledger](docs/04-mobile.png) | ![Empty workspace and onboarding](docs/01-overview.png) | ![Fictional correction preserves original receipt](docs/03-correction.png) |

Every amount and note shown in these screenshots is fictional demonstration data. No client, actual transaction, bank payment or financial result is represented.

## Who it is for and why it matters

Built for **freelancers, independent contractors and small service studios** that agree on milestone-based work and need a straightforward way to reconcile manually confirmed receipts. Spreadsheet rounding, partial payments and corrections can make simple project balances difficult to explain; MilestoneLedger keeps the agreed allocation and recorded history together.

Use it to plan a 70/30 or custom split, record a partial advance, review the remaining balance, correct a mistaken entry without silently removing history, and export a redacted project summary. It complements your own bank records and bookkeeping rather than processing or verifying money.

## The workflow

1. Enter an **agreed fee**, add milestone names and percentage shares. Start with 70/30 or choose any exact 100% arrangement.
2. Record a receipt only after personally verifying it through your own account records. Partial receipts are supported; entries exceeding the outstanding milestone are rejected.
3. Correct mistaken receipts with a void event and an explicit reason. The original remains in history, so the balances and changes stay explainable.
4. Export a **redacted** CSV, JSON or print/PDF summary, or save a separate private full backup and restore it through a validated preview and explicit confirmation.

## Key design choices

- Currency is stored as integer paise; percentage shares are integer basis points. Allocation rounds down per milestone, then assigns the exact residual to the final milestone.
- A recorded payment history locks the plan; it cannot silently change under past receipts.
- Validation reconstructs and checks backup history in order, including duplicate IDs, impossible or overallocated receipts, dates and correction targets.
- One active ledger is stored in this browser. Reload preserves it, and a stale-tab revision check blocks accidental overwrites detected from another tab. Export private backups before resetting.
- Redacted exports contain counts, milestone numbers, percentages and amounts, not private labels, reference notes, dates or correction reasons.
- Installable PWA shell, accessible controls, responsive layout and offline local writes after the first successful cache.

## Run locally

Node.js 20+ and Python 3 are sufficient; the app itself has no dependencies, server database, keys or paid services.

```bash
npm test
npm run build
npm run preview
```

Open `http://localhost:4172`. The included Vercel config serves the static `dist` folder after `npm run build`.

## Architecture

```mermaid
flowchart TD
  A[Agreed fee and percentage splits] --> B[Integer paise allocator]
  B --> C[Validated local ledger]
  D[Personally confirmed receipt] --> C
  E[Correction event] --> C
  C --> F[Derived balance and history]
  C --> G[Redacted CSV / JSON / print]
  C --> H[Private backup / validated restore]
  I[Service worker] --> J[Static app shell only]
```

`public/model.mjs` contains pure validation, exact allocation, history derivation and export logic. `public/app.mjs` handles rendering, localStorage, backup preview, explicit entry actions and input state. No source labels or payment data are transmitted over a network.

## Verified behavior

This is a reconstructed release, not a byte-identical copy of a prior temporary workspace.

- 35/35 Node model tests: money and share precision, residual allocation, invalid shares, overpayment prevention, duplicate and malformed history rejection, correction, redacted exports, backup round-trip.
- 45 actual Chromium browser assertions: first-run controls, exact 70/30 plan and confirmed receipt, correction chronology, real CSV/JSON downloads and redacted actual PDF, corrupt/preview/cancel/confirmed restore, local storage persistence, cold offline receipt writes, cross-tab stale-write blocking, navigation and 320/390/768 px no-overflow.
- Three axe-core WCAG 2 A/AA and 2.1 A/AA automated scans (empty, populated, mobile) found zero violations after contrast fixes. This is not a full accessibility certification.
- Four original screenshots captured against the actual app, using fictional sample data.

Reproduce browser tests with `npm run preview` then `python tests/browser.py` (Playwright Chromium + Poppler's `pdftotext` required). Optionally supply an installed Chromium via `CHROMIUM_EXECUTABLE`. Public production demo returned HTTP 200. A fresh browser context tested the fictional plan, manually entered fictional advance, redacted actual JSON download, correction history and reload persistence on the live site, with no page errors and only same-origin requests. Local cold-offline writes passed; hosted cold-offline behavior, other browsers and physical-device install remain unverified.

## Privacy and limitations

MilestoneLedger does **not** create invoices, contact clients, send payment instructions, process UPI or bank payments, verify transactions, automatically collect money, or replace accounting software. Receipt records are a manual local bookkeeping aid, not financial-service confirmation.

Browser storage is not encrypted and may be cleared by your browser. Private backup files contain sensitive project labels and references, so keep them secure. Inspect redacted reports before sharing; amounts themselves may still be private. No automatic sync or concurrent transactional storage is provided. The workspace supports up to 12 milestones and 400 immutable receipt/correction entries.
