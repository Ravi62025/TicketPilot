import { Routes, Route } from "react-router-dom";
import Layout from "./layout/Layout";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import HelpCenter from "./pages/HelpCenter";
import ArticleDetail from "./pages/ArticleDetail";
import ArticlesList from "./pages/ArticlesList";
import ArticleEditor from "./pages/ArticleEditor";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Tickets from "./pages/Tickets";
import NewTicket from "./pages/NewTicket";
import TicketDetail from "./pages/TicketDetail";
import NotFound from "./components/NotFound";
import ErrorBoundary from "./components/ErrorBoundary";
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
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/new" element={<NewTicket />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="help-center" element={<HelpCenter />} />
        <Route path="help-center/:id" element={<ArticleDetail />} />
        <Route path="admin/articles" element={
          <ProtectedRoute roles={["admin"]}>
            <ArticlesList />
          </ProtectedRoute>
        } />
        <Route path="admin/articles/new" element={
          <ProtectedRoute roles={["admin"]}>
            <ArticleEditor />
          </ProtectedRoute>
        } />
        <Route path="admin/articles/:id/edit" element={
          <ProtectedRoute roles={["admin"]}>
            <ArticleEditor />
          </ProtectedRoute>
        } />
        <Route path="admin/users" element={
          <ProtectedRoute roles={["admin"]}>
            <Users />
          </ProtectedRoute>
        } />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
