---
name: dwelly-react
description: Use when adding a React page or component — defines file layout, Tailwind conventions, tRPC hook usage, and routing.
---

# React — adding a page

## Layout

- Pages: `src/client/pages/<Name>.tsx`. One default export per file.
- Reusable components: `src/client/components/<Name>.tsx`.
- Add the route in `src/client/App.tsx` `<Routes>`.

## Pattern

```tsx
import { Link } from "react-router-dom";
import { trpc } from "../trpc.js";

export function BookingsPage() {
  const q = trpc.bookings.recent.useQuery({ days: 30 });

  if (q.isLoading) return <p className="p-8 text-slate-500">Loading…</p>;
  if (q.error) return <p className="p-8 text-red-600">{q.error.message}</p>;

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <Link to="/" className="text-sm text-blue-600 hover:underline">
        ← Home
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Bookings (last 30 days)</h1>
      <ul className="mt-4 space-y-2">
        {q.data?.map((b) => (
          <li key={b.id} className="rounded border bg-white p-3">
            #{b.id} — agency {b.agencyId} — {b.amount}
          </li>
        ))}
      </ul>
    </main>
  );
}
```

## Tailwind conventions

- Layout: `min-h-screen bg-slate-50 p-8` for page-level wrappers.
- Tables: `w-full border-collapse text-sm` with `<thead className="bg-slate-100">`.
- Loading: `text-slate-500`. Error: `text-red-600`. Link: `text-blue-600 hover:underline`.
- No custom CSS files — use Tailwind utilities only.

## Rules

- **No** `any`. If a type is hard, write a `Pick<>` or `Omit<>` rather than `any`.
- **No** `useEffect` for data fetching — use `trpc.<route>.useQuery / useMutation`.
- **No** state management library — TanStack Query is the cache.
- **Always** handle loading + error states explicitly.
