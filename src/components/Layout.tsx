import { NavLink, Outlet } from "react-router-dom";
import { logout } from "../lib/auth";

type LayoutProps = {
  onLogout: () => void;
};

export function Layout({ onLogout }: LayoutProps) {
  const handleLogout = () => {
    logout();
    onLogout();
  };

  return (
    <div className="app-shell">
      <header className="app-header no-print">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            IG
          </div>
          <div>
            <p className="brand-name">Invoice Gen</p>
            <p className="brand-sub">Local browser storage</p>
          </div>
        </div>
        <nav className="main-nav" aria-label="Main">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
            Invoices
          </NavLink>
          <NavLink
            to="/clients"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Clients
          </NavLink>
          <NavLink
            to="/items"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Items
          </NavLink>
          <NavLink
            to="/company"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Company
          </NavLink>
          <button type="button" className="btn btn-small btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
