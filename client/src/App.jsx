import { Routes, Route } from "react-router-dom";
import Layout from "./layout/Layout";
import Preview from "./pages/Preview";
import Login from "./pages/Login";
import Register from "./pages/Register";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Layout />}>
        <Route index element={<Preview />} />
        <Route path="preview" element={<Preview />} />
        <Route path="tickets" element={<Preview />} />
        <Route path="support" element={<Preview />} />
        <Route path="help" element={<Preview />} />
        <Route path="analytics" element={<Preview />} />
        <Route path="admin" element={<Preview />} />
      </Route>
    </Routes>
  );
}

export default App;
