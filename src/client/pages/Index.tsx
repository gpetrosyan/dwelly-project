import { Link } from "react-router-dom";

export function IndexPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold text-slate-900">Dwelly Vibe Starter</h1>
      <nav className="mt-6 space-y-2">
        <Link className="block text-blue-600 hover:underline" to="/">
          Home
        </Link>
        <Link className="block text-blue-600 hover:underline" to="/agencies">
          Agencies (BigQuery demo)
        </Link>
      </nav>
    </main>
  );
}
