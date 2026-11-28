import type { Problem, WireEntry } from "./problem";

// One sentence per backend code. The backend sends codes and parameters, never wording, so this table is the only
// place the clerk's language lives. Codes are part of the API contract: they're never renamed once shipped.

type Describe = (p: Record<string, string | number | boolean>, problem: Problem) => string;

const messages: Record<string, Describe> = {
  // Request shape (the framework's 400s)
  "request.required": () => "Required.",
  "request.malformed": () => "The request couldn't be read (a bug in this page).",
  "request.invalidValue": () => "Not a valid value.",
  "request.tooLarge": () => "Too much data at once.",
  "request.offsetNotAllowed": () => "Enter a local time, without a time zone.",
  "request.invalid": () => "Not accepted.",

  // Lookups and concurrency
  "person.notFound": () => "This person no longer exists.",
  "product.notFound": () => "This product no longer exists.",
  "invoice.notFound": () => "This invoice doesn't exist.",
  "resource.conflict": () => "Someone else changed this first. Reload and try again.",
  "invoice.staleDraft": (p) =>
    `An invoice was issued since this draft opened (now at number ${p.lastIssued}). ` +
    "If it was this one (a second tab or a double click), check the invoice list before issuing again.",
  "invoice.staleProducts": () =>
    "Some products changed since this draft opened (stock, price or details). Refresh the products and check the lines.",

  // Paging
  "page.lessThanOne": () => "Pages start at 1.",
  "id.empty": () => "Required.",

  // Money and quantities
  "money.negative": () => "Can't be negative.",
  "money.fractionOfPiastre": () => "At most two decimals (whole piastres).",
  "quantity.notPositive": () => "Must be at least 1.",
  "quantityInStorage.negative": () => "Can't be negative.",
  "taxRate.outOfRange": (p) => `Must be between ${pct(p.min)} and ${pct(p.max)}.`,

  // Names, notes and text
  "name.required": () => "Required.",
  "name.tooLong": (p) => `At most ${p.max} characters.`,
  "note.required": () => "Required.",
  "note.tooLong": (p) => `At most ${p.max} characters.`,
  "reason.required": () => "Required.",
  "reason.tooLong": (p) => `At most ${p.max} characters.`,

  // People
  "role.disallowedRole": () => "Choose customer or supplier.",
  "person.mustHaveEmailOrPhone": () => "Enter an email or a phone number (or both).",
  "email.required": () => "Required.",
  "email.tooLong": (p) => `At most ${p.max} characters.`,
  "email.containsWhitespace": () => "An email can't contain spaces.",
  "email.notExactlyOneAt": () => "An email has exactly one @.",
  "email.nothingBeforeAt": () => "Something must come before the @.",
  "email.domainEdgeDot": () => "The part after the @ can't start or end with a dot.",
  "email.domainWithoutDot": () => "The part after the @ needs a dot (example.com).",
  "phone.required": () => "Required.",
  "phone.disallowedCharacters": () => "Digits only (and a leading +).",
  "phone.disallowedCountryCode": (p) => `Only ${p.allowed} numbers are accepted.`,
  "phone.disallowedLength": () => "Not the length of a mobile number.",
  "phone.disallowedProvider": (p) => `Must start with one of: ${p.allowed}.`,

  // Products
  "nextRestock.inThePast": () => "Can't be in the past.",
  "product.archived": () => "This product is archived.",
  "product.duplicate": (p) => `Already on line ${p.firstLine}: change that line's quantity instead.`,

  // Invoices
  "invoice.noLines": () => "Add at least one line.",
  "counterparty.sellingToSupplier": () => "This person is a supplier: sales go to customers.",
  "counterparty.buyingFromCustomer": () => "This person is a customer: purchases come from suppliers.",
  "issueDate.inTheFuture": (_, problem) =>
    "Can't be in the future." +
    (problem.serverTime ? ` The server's time is ${problem.serverTime.toLocaleString("en-GB")}: is this computer's clock off?` : ""),
  "issueDate.skippedByClockChange": () =>
    "This time didn't happen: the clocks went forward then. Pick a time an hour later.",
  "buyNumber.required": () => "Required.",
  "buyNumber.tooLong": (p) => `At most ${p.max} characters.`,

  // Ours: the server couldn't be reached at all
  "client.unreachable": () => "The server can't be reached. Is the API running?",
};

const pct = (v: unknown) => `${Math.round(Number(v) * 10000) / 100}%`;

const describe = (entry: WireEntry, problem: Problem): string => {
  if (entry.code.startsWith("http.")) {
    return `The server failed (status ${entry.code.slice(5)}). Try again; if it keeps happening, check the API's log.`;
  }
  const known = messages[entry.code];
  // An unknown code is a gap in this table, not something to hide: show the code itself.
  return known ? known(entry.parameters ?? {}, problem) : `Not accepted (${entry.code}).`;
};

export { describe };
