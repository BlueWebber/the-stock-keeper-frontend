import React from "react";
import Table from "../Table";
import CommentCell from "../CommentCell";
import Loading from "../Loading";
import Message from "../Message";
import config from "../../config";
import { post } from "../../api/client";
import useList from "../../api/useList";
import type { Person, Role } from "../../api/types";

const keyMap: Record<string, string> = {
  name: "Name",
  phone: "Phone",
  email: "Email",
  note: "Note",
};

const PeopleList = () => {
  const [role, setRole] = React.useState<Role>("Customer");
  const [page, setPage] = React.useState(1);
  const { rows: people, error, reload: fetchList } = useList<Person>(`people?role=${role}&page=${page}`);

  if (people === null) {
    return <Loading />;
  }

  return (
    <>
      <Table
        rows={people}
        keyMap={keyMap}
        searchKey="name"
        cellFunctions={{ note: CommentCell }}
        page={page}
        onPage={setPage}
        hasNext={people.length === config.pageSize}
        toolbar={
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as Role);
              setPage(1);
            }}
          >
            <option value="Customer">Customers</option>
            <option value="Supplier">Suppliers</option>
          </select>
        }
        expanderProps={{
          submit: async (body) => {
            const result = await post<Person>("people", body);
            if (!result.ok) return result.problem;
            await fetchList();
            return null;
          },
          fields: {
            name: { fieldName: "Name", fieldType: "text", defaultValue: "" },
            role: {
              fieldName: "Role",
              fieldType: "select",
              options: { Customer: "Customer", Supplier: "Supplier" },
              defaultValue: role,
            },
            phone: { fieldName: "Phone", fieldType: "tel", defaultValue: "" },
            email: { fieldName: "Email", fieldType: "text", defaultValue: "" },
            note: { fieldName: "Note", fieldType: "text", defaultValue: "" },
          },
        }}
      />
      <Message message={error} />
    </>
  );
};

export default PeopleList;
