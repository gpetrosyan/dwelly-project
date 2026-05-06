---
name: testing
description: Testing conventions — Jest 30 + @swc/jest, AAA structure, factories. Use when writing or modifying tests.
---

# Testing

Tests live in `__tests__/` colocated with source. Pattern: `<source>.ts` → `__tests__/<source>.spec.ts`.

## Tools

- Jest 30 + `@swc/jest` (no ts-jest).
- `jest.fn()` for mocks (not `jest.mock`-style hoisted; always inject via constructor where possible).
- Factories under `tests/factories/<model>.ts` returning typed instances.
- Playwright for smoke tests under `tests/smoke/`.

## Pattern

```ts
import { Foo } from "../foo.js";

describe("Foo", () => {
  it("does the thing", async () => {
    // arrange
    const dep = jest.fn().mockResolvedValue("ok");
    const foo = new Foo({ dep });

    // act
    const result = await foo.bar();

    // assert
    expect(result).toBe("ok");
    expect(dep).toHaveBeenCalledWith(/* expected args */);
  });
});
```

## Rules

- **Functions, not classes** for test files.
- **Explicit AAA**: `// arrange`, `// act`, `// assert` comments mandatory.
- **Inject mocks via constructor** — no `jest.mock(...)` of internal modules.
- **Cover every branch** — if you add an `if`, add a test for both sides.
- **Bug fixes ship with a test** that would have caught the bug.
- **Coverage threshold 80% statements**. Per-file PRs that drop coverage below threshold are rejected.
