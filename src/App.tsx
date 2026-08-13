import { useState } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { isAuthenticated } from "./lib/auth";
import { ClientsPage } from "./pages/ClientsPage";
import { CompanyPage } from "./pages/CompanyPage";
import { InvoiceEditorPage } from "./pages/InvoiceEditorPage";
import { InvoiceViewPage } from "./pages/InvoiceViewPage";
import { InvoicesPage } from "./pages/InvoicesPage";
import { ItemsPage } from "./pages/ItemsPage";
import { LoginPage } from "./pages/LoginPage";

export default function App() {
  const [authed, setAuthed] = useState(() => isAuthenticated());

  if (!authed) {
    return <LoginPage onSuccess={() => setAuthed(true)} />;
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout onLogout={() => setAuthed(false)} />}>
          <Route index element={<InvoicesPage />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="items" element={<ItemsPage />} />
          <Route path="company" element={<CompanyPage />} />
          <Route path="invoices/new" element={<InvoiceEditorPage />} />
          <Route path="invoices/:id" element={<InvoiceViewPage />} />
          <Route path="invoices/:id/edit" element={<InvoiceEditorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
