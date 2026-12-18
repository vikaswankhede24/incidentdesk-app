import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { LoginForm } from "../components/LoginForm.jsx";

export function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">IncidentDesk</h1>
            <p className="text-sm text-slate-500">Sign in to the operations console</p>
          </div>
        </div>
        <LoginForm />
        <p className="mt-6 text-sm text-slate-500">
          New here?{" "}
          <Link to="/signup" className="font-medium text-emerald-600 hover:text-emerald-700">
            Create an account
          </Link>
        </p>
        <p className="mt-3 text-xs text-slate-400">
          Demo account: jane.d@incidentdesk.com / password123
        </p>
      </div>
    </div>
  );
}
