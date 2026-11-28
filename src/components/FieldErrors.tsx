import styles from "./styles/message.module.css";

// The server's messages for one field, shown right under it.
const FieldErrors = ({ messages }: { messages?: string[] }) => {
  if (!messages || messages.length === 0) return null;
  return (
    <div className={styles["field-errors"]}>
      {messages.map((m, i) => (
        <span key={i}>{m}</span>
      ))}
    </div>
  );
};

export default FieldErrors;
