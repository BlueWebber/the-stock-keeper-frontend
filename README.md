# The Stock Keeper (client)

The web client for [The Stock Keeper](https://github.com/BlueWebber/the-stock-keeper-ddd), a backend for a small shop's records: customers and
suppliers, products and stock, and sale and purchase invoices. Built with React 19, TypeScript and Vite, without a UI
library.

## Screens

| Screen | What it does |
|---|---|
| **People** | Customers and suppliers, paged, with a form to add one |
| **Stock** | Products with prices, stock on hand and last restock, with a form to add one |
| **Invoices** | Issued invoices, paged |
| **New invoice** | A sale or purchase draft, kept in the browser until it's issued |

## How it talks to the API

**Errors are values, and the wording is the client's.** The backend answers every client error in one shape: error
codes per field (`lines.2.product`) and page-level codes, with parameters but no sentences. The client:

- returns results from its API calls instead of throwing (`api/client.ts`);
- reads the error shape once (`api/problem.ts`): the errors at a path, the errors under a prefix, and the page-level
  errors, including field errors no form shows, so none get lost;
- turns codes into wording in one place (`api/messages.ts`). An unknown code is shown as is, so a new backend rule is
  never silent.

Forms don't duplicate the server's rules: they send what was typed and show the server's answer under each field.

**The invoice draft handles the server's concurrency checks:**

- each line carries the version of its product, and the draft carries the last invoice number it saw;
- if another tab or user got there first, the server answers 409. The draft offers **Refresh (keeps your lines)** and
  flags the products that changed;
- errors appear on the line they're about;
- selling more than is in stock is allowed (overselling is legitimate) and shown as a warning;
- totals are labelled an estimate: the server computes the real ones when it issues the invoice.

**One origin in development.** Vite proxies `/api` to the backend, so the browser needs no CORS policy and can read
the response's `Date` header. When the server refuses an invoice dated in the future, the client compares the server's
clock with its own to tell "your clock is off" apart from a typo.

## Running it

Start the backend first (see its README); the proxy expects it on `http://localhost:5199`.

```
npm install
npm run dev
```

## Layout

```
src/
  api/          client.ts (fetch → results), problem.ts (the error shape), messages.ts (code → wording),
                useList.ts (paged lists), types.ts
  components/   people/, stock/, invoices/ (list and draft), shared table, cells, field errors, navigation
  config.ts     the API's base path and page size
```
