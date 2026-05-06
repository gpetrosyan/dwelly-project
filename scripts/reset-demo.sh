#!/usr/bin/env bash
set -euo pipefail

if [[ "${1:-}" != "--yes" ]]; then
  echo "This removes the demo (agencies, prioritize, audit_log examples) — but keeps the audit_log table for new use cases."
  echo "Re-run with --yes to confirm."
  exit 1
fi

rm -f src/server/trpc/routers/agencies.ts
rm -f src/server/trpc/routers/prioritize.ts
rm -f src/server/trpc/routers/__tests__/agencies.spec.ts
rm -f src/server/trpc/routers/__tests__/prioritize.spec.ts
rm -f src/client/pages/Agencies.tsx
rm -f tests/smoke/agencies.spec.ts

# Strip mounts from router.ts (best-effort)
node -e "
const fs = require('node:fs');
const p = 'src/server/trpc/router.ts';
let t = fs.readFileSync(p, 'utf8');
t = t.replace(/^import \{ agenciesRouter \} from .+\n/m, '');
t = t.replace(/^import \{ prioritizeRouter \} from .+\n/m, '');
t = t.replace(/\s+agencies: agenciesRouter,/g, '');
t = t.replace(/\s+prioritize: prioritizeRouter,/g, '');
fs.writeFileSync(p, t);
"

# Update App.tsx routes
node -e "
const fs = require('node:fs');
const p = 'src/client/App.tsx';
let t = fs.readFileSync(p, 'utf8');
t = t.replace(/^import \{ AgenciesPage \} from .+\n/m, '');
t = t.replace(/<Route path=\"\/agencies\" element=\{<AgenciesPage \/>\} \/>\n\s*/g, '');
fs.writeFileSync(p, t);
"

echo "Demo removed. Run npm run typecheck && npm test to verify."
