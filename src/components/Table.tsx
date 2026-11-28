import React from "react";
import styles from "./styles/table.module.css";
import Expander, { type ReducedExpanderProps } from "./Expander";

// One page of rows from the server, searchable and sortable on this page, with a create form. The backend has no
// edit or delete endpoints yet, so neither has a button.

type Cell = string | boolean | number | null;

type CellFunction = (props: { value: Cell }) => React.JSX.Element;

type CellFunctions = Record<string, CellFunction>;

interface TableProps<T> {
  rows: T[];
  // Column key → header; only these columns are shown, in this order.
  keyMap: Record<string, string>;
  searchKey: string;
  cellFunctions?: CellFunctions;
  expanderProps: ReducedExpanderProps;
  page: number;
  onPage: (page: number) => void;
  // A full page means there may be more.
  hasNext: boolean;
  toolbar?: React.ReactNode;
}

const Table = <T extends { id: string }>({
  rows,
  keyMap,
  searchKey,
  cellFunctions = {},
  expanderProps,
  page,
  onPage,
  hasNext,
  toolbar,
}: TableProps<T>) => {
  const [search, setSearch] = React.useState<string>("");
  const [sortColumn, setSortColumn] = React.useState<{ key: string; asc: boolean } | null>(null);
  const [create, setCreate] = React.useState<boolean>(false);

  const cell = (item: T, key: string) => (item as Record<string, Cell>)[key];

  const sortOnClick = (k: string) => {
    const asc = sortColumn?.key === k && sortColumn.asc === false;
    setSortColumn({ key: k, asc });
  };

  const currentList = rows
    .filter((item) => String(cell(item, searchKey) ?? "").toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      // Unsorted: the server's order (by name).
      if (!sortColumn) return 0;
      const left = cell(a, sortColumn.key) ?? "";
      const right = cell(b, sortColumn.key) ?? "";
      if (left === right) return 0;
      return (left > right ? 1 : -1) * (sortColumn.asc ? 1 : -1);
    });

  return (
    <div id={styles["container"]}>
      <div id={styles["input-container"]}>
        <input placeholder="Search this page..." value={search} onChange={(e) => setSearch(e.target.value)} />
        {toolbar}
        <button id={styles["create-button"]} onClick={() => setCreate(!create)}>
          Create
        </button>
      </div>
      <div id={styles["div-table"]}>
        <table>
          <thead>
            <tr>
              {Object.entries(keyMap).map(([k, v]) => (
                <td onClick={() => sortOnClick(k)} key={k}>
                  {sortColumn?.key === k ? `${v} ${sortColumn.asc ? "▲" : "▼"}` : v}
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentList.map((item) => (
              <tr key={item.id}>
                {Object.keys(keyMap).map((k) => {
                  const Comp = cellFunctions[k];
                  return Comp ? <Comp value={cell(item, k)} key={k} /> : <td key={k}>{cell(item, k)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div id={styles["pager"]}>
        <button disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ◀
        </button>
        <label>Page {page}</label>
        <button disabled={!hasNext} onClick={() => onPage(page + 1)}>
          ▶
        </button>
      </div>
      {create && <Expander {...expanderProps} closeExpander={() => setCreate(false)} />}
    </div>
  );
};

export default Table;
export type { Cell, CellFunctions, CellFunction };
