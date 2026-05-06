---
name: frontend-conventions
description: TypeScript + React + Tailwind conventions for the client side. Use when writing or modifying client code.
---

# Frontend conventions

## TypeScript

- Strict mode, no `any`.
- Interfaces for object shapes; type aliases for unions/computed types.
- `verbatimModuleSyntax: true` is on — use `import type` for type-only imports.

## React

- Functional components only. No class components.
- One component per file. Default export disallowed; named export is the rule.
- Hooks at top of body, in order: state → effect → derived → handlers → render.

## Data fetching

- `trpc.<route>.useQuery / useMutation`. No raw `fetch`. No `useEffect` for fetching.

## Tailwind

- Utility-first. No custom CSS files (only `index.css` with `@import "tailwindcss"`).
- Common utility groupings (recommended): page wrapper `min-h-screen bg-slate-50 p-8`; table `w-full border-collapse text-sm`; link `text-blue-600 hover:underline`.

## Accessibility

- Every `<img>` has `alt`. Every form input has a `<label htmlFor>` or `aria-label`.
- Color contrast: never rely on color alone for state — pair with text or icon.

## Tests

- Tests colocated as `__tests__/<Component>.spec.tsx`.
- Use `@testing-library/react` (add when first frontend test is written).
