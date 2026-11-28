import React from "react";
import { Link, useLocation } from "react-router";
import "./styles/nav.css";

const NavLinks: { link: string; text: string }[] = [
  { link: "/", text: "Front Page" },
  { link: "/stock", text: "Stock" },
  { link: "/people", text: "People" },
  { link: "/invoices", text: "Invoices" },
];

const Nav = () => {
  const [expanded, setExpanded] = React.useState<boolean>(false);
  const location = useLocation();

  return (
    <>
      <nav className={expanded ? "expanded" : ""}>
        {NavLinks.map((link) => (
          <Link
            to={link.link}
            className={link.link === location.pathname ? "current" : ""}
            key={link.link}
            onClick={() => setExpanded(false)}
          >
            {link.text}
          </Link>
        ))}
      </nav>
      <button
        id="expand-button"
        className={expanded ? "expanded" : ""}
        onClick={() => setExpanded(!expanded)}
      ></button>
    </>
  );
};

export default Nav;
