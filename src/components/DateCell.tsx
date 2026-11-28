import type { CellFunction } from "./Table";

// A "yyyy-MM-dd" date from the server, shown as dd/MM/yyyy. Formatted from the text, not through Date, so no time zone
// can shift the day.
const DateCell: CellFunction = ({ value }) => {
  if (typeof value !== "string") return <td></td>;
  const [year, month, day] = value.slice(0, 10).split("-");
  return <td>{`${day}/${month}/${year}`}</td>;
};

export default DateCell;
