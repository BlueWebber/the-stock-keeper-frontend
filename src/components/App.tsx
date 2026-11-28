import { Outlet } from "react-router";
import Nav from "./Nav";
import "./styles/app.css";

function App() {
  return (
    <>
      <main>
        <h1>The Stock Keeper</h1>
        <Nav />
        <Outlet />
      </main>
    </>
  );
}

export default App;
