import React from "react";
import styles from "./styles/message.module.css";

// Page-level messages (general errors). Field errors sit next to their field instead (FieldErrors).
const Message = ({ message }: { message: string | string[] }) => {
  const messageRef = React.useRef<HTMLDivElement>(null);
  const lines = Array.isArray(message) ? message : message === "" ? [] : [message];
  const key = lines.join("\n");

  React.useEffect(() => {
    if (key === "") return;
    messageRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, [key]);

  return (
    <div id={styles["message"]} ref={messageRef}>
      {lines.map((line, i) => (
        <span key={i}>{line}</span>
      ))}
    </div>
  );
};

export default Message;
