import React from "react";
import styles from "./styles/invoices.module.css";
import InvoiceDraft from "./InvoiceDraft";
import Loading from "../Loading";
import Message from "../Message";
import config from "../../config";
import useList from "../../api/useList";
import type { InvoiceSummary } from "../../api/types";

const money = (amount: number) => `${amount.toFixed(2)} EGP`;

// The server sends Cairo wall-clock time without an offset; show it as sent (no time-zone conversion).
const localTime = (text: string) => {
  const [date, time] = text.split("T");
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year} ${time.slice(0, 5)}`;
};

const Invoices = () => {
  const [page, setPage] = React.useState(1);
  const { rows: invoices, error, reload: fetchList } = useList<InvoiceSummary>(`invoices?page=${page}`);
  const [draft, setDraft] = React.useState<"sale" | "purchase" | null>(null);

  if (invoices === null) {
    return <Loading />;
  }

  return (
    <>
      <div id={styles["container"]}>
        <div id={styles["toolbar"]}>
          <button onClick={() => setDraft("sale")}>New Sale</button>
          <button onClick={() => setDraft("purchase")}>New Purchase</button>
        </div>
        <div id={styles["invoices-container"]}>
          {invoices.length === 0 && <label>No invoices on this page.</label>}
          {invoices.map((invoice) => (
            <div key={invoice.id}>
              <div>
                <label>
                  <span>{invoice.sellNumber !== null ? "Sale" : "Purchase"}:</span>{" "}
                  {invoice.sellNumber !== null ? `#${invoice.sellNumber}` : `supplier's #${invoice.buyNumber}`}
                </label>
                <label>
                  <span>{invoice.sellNumber !== null ? "Customer" : "Supplier"}:</span> {invoice.counterpartyName}
                </label>
                <label>
                  <span>Issued:</span> {localTime(invoice.issueDate)}
                </label>
                <label>
                  <span>Net:</span> {money(invoice.net)} <span>Tax:</span> {money(invoice.tax)}{" "}
                  <span>Total:</span> {money(invoice.total)}
                </label>
              </div>
            </div>
          ))}
        </div>
        <div id={styles["pager"]}>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            ◀
          </button>
          <label>Page {page}</label>
          <button disabled={invoices.length < config.pageSize} onClick={() => setPage(page + 1)}>
            ▶
          </button>
        </div>
        <Message message={error} />
      </div>
      {draft && (
        <InvoiceDraft
          kind={draft}
          onClose={() => setDraft(null)}
          onIssued={() => {
            setDraft(null);
            setPage(1);
            fetchList();
          }}
        />
      )}
    </>
  );
};

export default Invoices;
