import { Routes, Route } from "react-router-dom";
import Layout from "./layout/Layout";
import Dashboard from "./pages/Dashboard";
import ComingSoon from "./pages/ComingSoon";
import PreviewComponents from "./pages/PreviewComponents";
import HelpCenter from "./pages/HelpCenter";
import ArticleDetail from "./pages/ArticleDetail";
import ArticlesList from "./pages/ArticlesList";
import ArticleEditor from "./pages/ArticleEditor";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Tickets from "./pages/Tickets";
import NewTicket from "./pages/NewTicket";
import TicketDetail from "./pages/TicketDetail";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected app routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="preview-components" element={<PreviewComponents />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/new" element={<NewTicket />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="help-center" element={<HelpCenter />} />
        <Route path="help-center/:id" element={<ArticleDetail />} />
        <Route path="admin/articles" element={<ArticlesList />} />
        <Route path="admin/articles/new" element={<ArticleEditor />} />
        <Route path="admin/articles/:id/edit" element={<ArticleEditor />} />
        <Route path="support" element={<ComingSoon />} />
        <Route path="help" element={<ComingSoon />} />
        <Route path="analytics" element={<ComingSoon />} />
        <Route
          path="admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ComingSoon />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
