import { Link } from "react-router-dom";
import { trpc } from "../trpc.js";

export function AgenciesPage() {
  const q = trpc.agencies.list.useQuery();
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <Link to="/" className="text-sm text-blue-600 hover:underline">
        ← Home
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Agencies</h1>
      {q.isLoading && <p className="mt-4 text-slate-500">Loading…</p>}
      {q.error && <p className="mt-4 text-red-600">{q.error.message}</p>}
      {q.data && (
        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-slate-100 text-left">
              <th className="p-2">ID</th>
              <th className="p-2">Name</th>
              <th className="p-2">City</th>
              <th className="p-2">Website</th>
            </tr>
          </thead>
          <tbody>
            {q.data.map((a) => (
              <tr key={a.id} className="border-b hover:bg-slate-50">
                <td className="p-2 font-mono">{a.id}</td>
                <td className="p-2">{a.name}</td>
                <td className="p-2">{a.city ?? ""}</td>
                <td className="p-2">
                  {a.website ? (
                    <a href={a.website} className="text-blue-600">
                      {a.website}
                    </a>
                  ) : (
                    ""
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
