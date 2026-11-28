import React from "react";
import Table from "../Table";
import Loading from "../Loading";
import Message from "../Message";
import CommentCell from "../CommentCell";
import DateCell from "../DateCell";
import config from "../../config";
import { post } from "../../api/client";
import useList from "../../api/useList";
import type { Product } from "../../api/types";

const keyMap: Record<string, string> = {
  name: "Name",
  quantityInStorage: "In Storage",
  sellPrice: "Sell Price (EGP)",
  note: "Note",
  lastRestock: "Last Restock",
  nextRestock: "Next Restock",
};

// "" means not sent; anything else goes as typed (a non-number becomes NaN → null, which the server reports).
const numberOrAbsent = (text: string) => (text.trim() === "" ? undefined : Number(text));

const StockList = () => {
  const [page, setPage] = React.useState(1);
  const { rows: products, error, reload: fetchList } = useList<Product>(`products?page=${page}`);

  if (products === null) {
    return <Loading />;
  }

  return (
    <>
      <Table
        rows={products}
        keyMap={keyMap}
        searchKey="name"
        cellFunctions={{ note: CommentCell, lastRestock: DateCell, nextRestock: DateCell }}
        page={page}
        onPage={setPage}
        hasNext={products.length === config.pageSize}
        expanderProps={{
          submit: async (body) => {
            const result = await post<Product>("products", body);
            if (!result.ok) return result.problem;
            await fetchList();
            return null;
          },
          transformForm: (form) => ({
            name: form.name,
            quantityInStorage: numberOrAbsent(form.quantityInStorage),
            sellPrice: numberOrAbsent(form.sellPrice) ?? null,
            note: form.note,
            nextRestock: form.nextRestock === "" ? undefined : form.nextRestock,
          }),
          fields: {
            name: { fieldName: "Name", fieldType: "text", defaultValue: "" },
            quantityInStorage: { fieldName: "In Storage (empty = 0)", fieldType: "number", defaultValue: "" },
            sellPrice: { fieldName: "Sell Price (EGP)", fieldType: "number", defaultValue: "" },
            note: { fieldName: "Note", fieldType: "text", defaultValue: "" },
            nextRestock: { fieldName: "Next Restock", fieldType: "date", defaultValue: "" },
          },
        }}
      />
      <Message message={error} />
    </>
  );
};

export default StockList;
