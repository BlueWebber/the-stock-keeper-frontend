import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./components/styles/global.css";
import Router from "./components/Router.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router />
  </StrictMode>,
);
