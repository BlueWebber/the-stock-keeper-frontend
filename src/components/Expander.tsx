import React from "react";
import Message from "./Message";
import FieldErrors from "./FieldErrors";
import styles from "./styles/expander.module.css";
import type { Problem } from "../api/problem";

// A create form for a table row. It doesn't validate: the server does, and its errors land under each field (by the
// field's JSON name) or, for page-level ones, in the message box.

type Field = {
  fieldName: string;
  fieldType: string;
  defaultValue: string | number;
  options?: Record<string, string>;
};

type ReducedExpanderProps = {
  // Turns the form's strings into the request body (numbers, absent fields).
  transformForm?: (data: Record<string, string>) => Record<string, unknown>;
  fields: Record<string, Field>;
  // Resolves to null on success, else the server's problem.
  submit: (body: Record<string, unknown>) => Promise<Problem | null>;
};

type ExpanderProps = { closeExpander: () => void } & ReducedExpanderProps;

const Expander = ({ closeExpander, transformForm, fields, submit }: ExpanderProps): React.JSX.Element => {
  const [problem, setProblem] = React.useState<Problem | null>(null);
  const [sending, setSending] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  const handleSubmit = async () => {
    const form = Object.fromEntries(new FormData(formRef.current!).entries()) as Record<string, string>;
    setSending(true);
    const result = await submit(transformForm ? transformForm(form) : form);
    setSending(false);
    if (result === null) {
      closeExpander();
    } else {
      setProblem(result);
    }
  };

  return (
    <div id={styles["expander"]}>
      <div id={styles["controls"]}>
        <button onClick={handleSubmit} disabled={sending}>
          ✔
        </button>
        <button onClick={closeExpander}>✖</button>
      </div>
      <form onSubmit={(e) => e.preventDefault()} ref={formRef}>
        {Object.entries(fields).map(([k, v]) => (
          <div key={k}>
            <label>{v.fieldName}</label>
            {v.fieldType === "select" ? (
              <select name={k} defaultValue={v.defaultValue}>
                {Object.entries(v.options!).map(([optionKey, optionText]) => (
                  <option value={optionKey} key={optionKey}>
                    {optionText}
                  </option>
                ))}
              </select>
            ) : (
              <input name={k} type={v.fieldType} step="any" defaultValue={v.defaultValue} />
            )}
            <FieldErrors messages={problem?.at(k)} />
          </div>
        ))}
      </form>
      <Message message={problem?.generalMessages((path) => path in fields) ?? []} />
    </div>
  );
};

export default Expander;
export type { ReducedExpanderProps };
