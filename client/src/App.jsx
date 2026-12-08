import { Routes, Route } from "react-router-dom";
import Layout from "./layout/Layout";
import Preview from "./pages/Preview";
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
        <Route index element={<Preview />} />
        <Route path="preview" element={<Preview />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/new" element={<NewTicket />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="support" element={<Preview />} />
        <Route path="help" element={<Preview />} />
        <Route path="analytics" element={<Preview />} />
        <Route
          path="admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <Preview />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
