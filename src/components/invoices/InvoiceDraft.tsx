import React from "react";
import styles from "./styles/createInvoice.module.css";
import Loading from "../Loading";
import Message from "../Message";
import FieldErrors from "../FieldErrors";
import { get, getAll, post } from "../../api/client";
import type { Problem } from "../../api/problem";
import type { InvoiceSummary, Person, Product } from "../../api/types";

// A draft lives only here, in the browser; the server sees one "issue" request. The draft sends back what it was
// based on, so the server can refuse a stale one: lastIssued (the 'invoice' counter when the draft opened) and each
// product's version. Nothing is validated here: the server's errors land next to the field they name.

type Kind = "sale" | "purchase";

type DraftLine = {
  product: Product; // as the draft saw it: its version goes back with the line
  quantity: string;
  unitPrice: string; // purchases only: the supplier's price
  discount: string;
  taxPercent: string; // typed as a percentage, sent as a fraction (14 → 0.14)
};

const HEADER_FIELDS = ["counterparty", "issueDate", "buyNumber", "lastIssued", "lines"];

// "" → null: the server answers request.required under the field, instead of this page guessing a value.
const numberOrNull = (text: string) => (text.trim() === "" ? null : Number(text));

const nowLocal = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

// An estimate only: the server computes and stores the real figures (rounding per line, away from zero).
const estimate = (lines: DraftLine[], kind: Kind) => {
  let net = 0;
  let tax = 0;
  for (const line of lines) {
    const price = kind === "sale" ? line.product.sellPrice : Number(line.unitPrice) || 0;
    const lineNet = Math.max(price * (Number(line.quantity) || 0) - (Number(line.discount) || 0), 0);
    net += lineNet;
    tax += Math.round(lineNet * ((Number(line.taxPercent) || 0) / 100) * 100) / 100;
  }
  return { net, tax, total: net + tax };
};

const InvoiceDraft = ({ kind, onClose, onIssued }: { kind: Kind; onClose: () => void; onIssued: (invoice: InvoiceSummary) => void }) => {
  const [loadProblem, setLoadProblem] = React.useState<Problem | null>(null);
  const [lastIssued, setLastIssued] = React.useState<number | null>(null);
  const [people, setPeople] = React.useState<Person[] | null>(null);
  const [products, setProducts] = React.useState<Product[] | null>(null);

  const [counterparty, setCounterparty] = React.useState("");
  const [issueDate, setIssueDate] = React.useState(nowLocal);
  const [buyNumber, setBuyNumber] = React.useState("");
  const [lines, setLines] = React.useState<DraftLine[]>([]);

  const [search, setSearch] = React.useState("");
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [problem, setProblem] = React.useState<Problem | null>(null);
  const [sending, setSending] = React.useState(false);
  // Products whose version moved on the last refresh: their lines are flagged for the clerk to check.
  const [changed, setChanged] = React.useState<Set<string>>(new Set());

  const loadProducts = async () => {
    const result = await getAll<Product>("products");
    if (!result.ok) return setLoadProblem(result.problem);
    setProducts(result.data);
    return result.data;
  };

  const loadLastIssued = async () => {
    const result = await get<{ lastIssued: number }>("invoices/last-issued");
    if (!result.ok) return setLoadProblem(result.problem);
    setLastIssued(result.data.lastIssued);
  };

  React.useEffect(() => {
    (async () => {
      await loadLastIssued();
      const role = kind === "sale" ? "Customer" : "Supplier";
      const found = await getAll<Person>(`people?role=${role}`);
      if (!found.ok) return setLoadProblem(found.problem);
      setPeople(found.data);
      setCounterparty(found.data[0]?.id ?? "");
      await loadProducts();
    })();
    // Loads once, when the draft opens: what it loaded is what it's based on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Line numbers shift when lines change, so errors keyed by them would point at the wrong line: drop them.
  const editLines = (next: DraftLine[]) => {
    setLines(next);
    setProblem(null);
  };

  const updateLine = (index: number, patch: Partial<DraftLine>) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));

  const addProduct = (product: Product) => {
    const existing = lines.findIndex((l) => l.product.id === product.id);
    if (existing !== -1) {
      updateLine(existing, { quantity: String((Number(lines[existing].quantity) || 0) + 1) });
    } else {
      editLines([...lines, { product, quantity: "1", unitPrice: "", discount: "", taxPercent: "14" }]);
    }
    setSearch("");
  };

  // After a 409: reload what the draft is based on, keep what the clerk typed.
  const refresh = async () => {
    await loadLastIssued();
    const fresh = await loadProducts();
    if (!fresh) return;
    const moved = new Set<string>();
    setLines(
      lines.flatMap((line) => {
        const now = fresh.find((p) => p.id === line.product.id);
        if (!now) return [line]; // gone: the server will say product.notFound on it
        if (now.version !== line.product.version) moved.add(now.id);
        return [{ ...line, product: now }];
      }),
    );
    setChanged(moved);
    setProblem(null);
  };

  const issue = async () => {
    if (lastIssued === null) return;
    const body = {
      counterparty: counterparty === "" ? null : counterparty,
      // datetime-local gives minutes; the contract takes local time without an offset.
      issueDate: issueDate === "" ? null : issueDate.length === 16 ? issueDate + ":00" : issueDate,
      ...(kind === "purchase" ? { buyNumber } : {}),
      lastIssued,
      lines: lines.map((line) => ({
        product: line.product.id,
        version: line.product.version,
        quantity: numberOrNull(line.quantity),
        ...(kind === "purchase" ? { unitPrice: numberOrNull(line.unitPrice) } : {}),
        ...(line.discount.trim() === "" ? {} : { discount: Number(line.discount) }),
        taxRate: line.taxPercent.trim() === "" ? null : Number((Number(line.taxPercent) / 100).toFixed(6)),
      })),
    };
    setSending(true);
    const result = await post<InvoiceSummary>(kind === "sale" ? "invoices/sales" : "invoices/purchases", body);
    setSending(false);
    if (result.ok) {
      onIssued(result.data);
    } else {
      setProblem(result.problem);
    }
  };

  if (loadProblem) {
    return (
      <div id={styles["create-invoice-container"]}>
        <div id={styles["top-controls"]}>
          <span />
          <button onClick={onClose}>✖</button>
        </div>
        <Message message={loadProblem.generalMessages()} />
      </div>
    );
  }

  if (people === null || products === null || lastIssued === null) {
    return <Loading />;
  }

  const shown = (path: string) =>
    HEADER_FIELDS.includes(path) || /^lines\.(\d+)(\.\w+)?$/.test(path) && Number(path.split(".")[1]) <= lines.length;
  const stale = problem && (problem.hasGeneral("invoice.staleDraft") || problem.hasGeneral("invoice.staleProducts"));
  const searched = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  const totals = estimate(lines, kind);

  return (
    <form id={styles["create-invoice-container"]} onSubmit={(e) => e.preventDefault()}>
      <div id={styles["top-controls"]}>
        <button type="button" onClick={issue} disabled={sending} title="Issue">
          ✔
        </button>
        <label className={styles["title"]}>{kind === "sale" ? "New Sale" : "New Purchase"}</label>
        <button type="button" onClick={onClose} title="Discard the draft">
          ✖
        </button>
      </div>

      <div>
        <label>{kind === "sale" ? "Customer" : "Supplier"}</label>
        <select value={counterparty} onChange={(e) => setCounterparty(e.target.value)}>
          {people.length === 0 && <option value="">No {kind === "sale" ? "customers" : "suppliers"} yet</option>}
          {people.map((p) => (
            <option value={p.id} key={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <FieldErrors messages={problem?.at("counterparty")} />
      </div>

      <div>
        <label>Issued at (Cairo time)</label>
        <input type="datetime-local" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        <FieldErrors messages={problem?.at("issueDate")} />
      </div>

      {kind === "purchase" && (
        <div>
          <label>Supplier's invoice number</label>
          <input value={buyNumber} onChange={(e) => setBuyNumber(e.target.value)} />
          <FieldErrors messages={problem?.at("buyNumber")} />
        </div>
      )}

      <div>
        <label>Lines</label>
        <input placeholder="Search products to add..." value={search} onChange={(e) => setSearch(e.target.value)} />
        {search && searched.length > 0 && (
          <div
            id={styles["dropdown-container"]}
            onMouseEnter={() => setDropdownOpen(true)}
            onMouseLeave={() => setDropdownOpen(false)}
          >
            <div id={styles["dropdown"]} className={dropdownOpen ? styles["dropdown-open"] : ""}>
              {searched.map((p) => (
                <div onClick={() => addProduct(p)} key={p.id}>
                  <span className={styles["dropdown-item-name"]}>{p.name}</span>
                  <span>{p.quantityInStorage} in storage</span>
                  <span>{p.sellPrice.toFixed(2)} EGP</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <FieldErrors messages={problem?.at("lines")} />

        <div id={styles["stock-list"]}>
          {lines.length === 0 && <label className={styles["stock-item"]}>No lines yet.</label>}
          {lines.map((line, index) => {
            const errors = problem?.under(`lines.${index + 1}`) ?? {};
            // Overselling is legal (stock may go negative), so it's a warning, not a block.
            const oversold = kind === "sale" && (Number(line.quantity) || 0) > line.product.quantityInStorage;
            return (
              <div key={line.product.id} className={`${styles["line"]} ${changed.has(line.product.id) ? styles["changed"] : ""}`}>
                <div className={styles["line-head"]}>
                  <label>
                    {index + 1}. {line.product.name}
                    {kind === "sale" && ` · ${line.product.sellPrice.toFixed(2)} EGP`}
                    {` · ${line.product.quantityInStorage} in storage`}
                    {changed.has(line.product.id) && " · changed, check it"}
                  </label>
                  <button type="button" onClick={() => editLines(lines.filter((_, i) => i !== index))} title="Remove line">
                    ✖
                  </button>
                </div>
                <FieldErrors messages={[...(errors[""] ?? []), ...(errors["product"] ?? []), ...(errors["version"] ?? [])]} />
                <div className={styles["line-fields"]}>
                  <div>
                    <label>Quantity</label>
                    <input type="number" value={line.quantity} onChange={(e) => updateLine(index, { quantity: e.target.value })} />
                    {oversold && <span className={styles["warning"]}>More than in storage.</span>}
                    <FieldErrors messages={errors["quantity"]} />
                  </div>
                  {kind === "purchase" && (
                    <div>
                      <label>Unit price (EGP)</label>
                      <input type="number" step="any" value={line.unitPrice} onChange={(e) => updateLine(index, { unitPrice: e.target.value })} />
                      <FieldErrors messages={errors["unitPrice"]} />
                    </div>
                  )}
                  <div>
                    <label>Discount (EGP)</label>
                    <input type="number" step="any" placeholder="0" value={line.discount} onChange={(e) => updateLine(index, { discount: e.target.value })} />
                    <FieldErrors messages={errors["discount"]} />
                  </div>
                  <div>
                    <label>Tax (%)</label>
                    <input type="number" step="any" value={line.taxPercent} onChange={(e) => updateLine(index, { taxPercent: e.target.value })} />
                    <FieldErrors messages={errors["taxRate"]} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <label>
          Estimate: net {totals.net.toFixed(2)} · tax {totals.tax.toFixed(2)} · total {totals.total.toFixed(2)} EGP
        </label>
      </div>

      <Message message={problem?.generalMessages(shown) ?? []} />
      {stale && (
        <div>
          <button type="button" onClick={refresh}>
            Refresh (keeps your lines)
          </button>
        </div>
      )}
    </form>
  );
};

export default InvoiceDraft;
