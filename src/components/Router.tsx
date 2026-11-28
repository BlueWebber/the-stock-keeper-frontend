import { createBrowserRouter, RouterProvider } from "react-router";
import App from "./App";
import StockList from "./stock/StockList";
import PeopleList from "./people/People";
import Invoices from "./invoices/Invoices";
import Home from "./Home";

/*
stock
customers
suppliers
invoices buy and sell

roles
*/

const routerLinks = createBrowserRouter([
  {
    path: "/",
    Component: App,
    children: [
      { path: "/", Component: Home },
      { path: "stock", Component: StockList },
      { path: "people", Component: PeopleList },
      { path: "invoices", Component: Invoices },
    ],
  },
]);

const Router = () => <RouterProvider router={routerLinks} />;

export default Router;
