import { Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { Sidebar } from "./Sidebar.jsx";

export function AppLayout() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="min-h-screen">
      <Sidebar user={user} />
      <main className="ml-64 min-h-screen p-8">
        <Outlet />
      </main>
    </div>
  );
}
