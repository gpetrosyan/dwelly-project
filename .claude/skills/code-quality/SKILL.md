---
name: code-quality
description: Universal code quality rules that apply to all code in the repository regardless of language. Use this when writing any code
---

# Code Quality

These rules apply to all code in the repository regardless of language.

## Naming

- Variables and parameters reveal intent: `user_count` not `n`
- Booleans read as questions: `is_valid`, `has_permission`
- Functions are verbs: `get_user`, `validate_input`
- No abbreviations unless universally understood
- No hardcoded users, paths, or usernames

## No magic values

Extract hardcoded strings and numbers to named constants or configuration. `0`, `1`, `-1`, and empty string in obvious contexts are acceptable.

## No duplication

- **Logic** — if the same pattern appears in multiple places, extract it to a shared function. Check whether a utility already exists before writing a new one.
- **Values** — every value has a single source-of-truth. Never set the same value in multiple places — they will drift apart.

## No dead code

Delete unused functions, unreachable branches, and unused imports. Do not keep code "for later" — version control already has it. Remove commented-out code.

## Comments

Comments explain _why_, not _what_. Remove stale comments that no longer match the code. Remove comments that state the obvious.

## Size

- Functions: ~40 lines max. Split larger ones.
- Classes: ~300 lines max. Split larger ones.
- Nesting: 3+ levels should be flattened with function extraction. <!-- soft-probe-ok: prose rule about code structure, not an agent verification step -->
- Files: ~400 lines max. Split larger ones.
