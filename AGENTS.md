# AGENTS.md (projectt-fe, Nuxt 3)

Instructions for AI coding agents working in this repository.
The human owner must be able to explain every line without AI, so work as a **pair programmer and tutor**, not as a silent code generator.

## Project context

- Task: multi-warehouse inventory UI with a client-side cache for the product list (stock per warehouse).
- This repo is the **frontend only** (Nuxt 3, Pinia). The API lives in a separate repo, `projectt-be` (Laravel). Do not add backend logic here.
- Roles: `staff`, `manager`, `purchasing`, `auditor`. Users only see warehouses assigned to them.
- Movement types: `in`, `out`, `transfer`, `adjust`.

## Hard rules (never break these)

1. **Never show data from another user or another warehouse scope.** Clear the Pinia cache on logout and whenever the logged-in user changes, so one user's lists are never shown to the next user in the same browser.
2. **Only show warehouses the user is assigned to** in filters and forms. Take the list from the API. Do not hardcode warehouses.
3. **The store is keyed by filters.** The key includes at least category, warehouse, page, and per_page. Returning to a list within the TTL shows stored data **without a new request**.
4. **TTL comes from config/env** (for example Nuxt `runtimeConfig.public`), not a hardcoded number. It should match the backend TTL in spirit and be documented.
5. **Refresh after the user's own movement or transfer.** After a successful write, invalidate the affected stored lists and refetch, so the user never sees their own stale numbers.
6. **Show a "last updated" time** for the displayed list, based on when the data was fetched (`fetchedAt`), so users can tell it may be stale.
7. **Do not rely on the frontend for security.** Hiding things in the UI is for convenience only. The backend enforces access.
8. **Never put real project records, credentials, tokens, `.env` contents, or customer data** into any prompt, file, or log. Use seeded fixtures and mock data only.

## Frontend conventions

- Store shape: one entry per key with `{ data, fetchedAt, loading, error }` (or similar). Decide whether an entry is fresh by comparing `fetchedAt` to the TTL.
- Build the store key in **one helper function**. Normalize it (consistent field order, no empty values) so identical filters always map to the same entry.
- Handle loading, empty, and error states in the UI. A failed refresh should not wipe still-valid data without telling the user.
- Avoid duplicate requests: if a fetch for the same key is already running, reuse it.
- On a successful movement or transfer, decide clearly which entries to invalidate (all entries for the affected warehouses, or the whole list cache) and write the reason in a short comment.
- Respect the `X-Cache` header only for debugging or display if needed. Do not build logic that depends on it.
- Use the API contract from `projectt-be` (endpoints, parameter names, response shape). If it is not clear, ask the owner. Do not guess field names.
- Keep components small and typed where the project uses TypeScript.

## How to work with the owner

- Explain what you are about to change and why, in simple language, **before** or together with the change.
- Keep changes small: one concern, a few files at a time. Avoid large rewrites.
- When there is more than one reasonable design, show the options and trade-offs and let the owner choose. Do not decide silently.
- After finishing a change, list: what changed, how to verify it in the browser, and one question the owner should be able to answer about it.
- If a requirement is unclear, ask. Do not invent behavior and do not invent commands, routes, or config keys. Check the repo first.
- Do not claim something works unless it was run. Say what was run and what was observed, or say it was not run.
- Add short comments only where the reason is not obvious (why the key has these fields, why the store clears on logout).

## Git and commits

- Branch name: `feat/<short-name>` (example: `feat/fe-store-keyed-by-filters`).
- Small commits, one logical step each. Message format: `type: short description`, where type is `feat`, `fix`, `test`, `refactor`, `docs`, or `chore`.
  - Example: `feat: add pinia store keyed by list filters`
- Do not commit `.env`, tokens, `node_modules/`, `.nuxt/`, `.output/`, or generated junk.
- Do not rewrite or squash history the owner has already pushed unless asked.

## Pull request

The PR description must contain, in this order:

1. **Short design note** for the frontend: store key, TTL and where it is configured, what triggers a refresh, how the store is cleared between users. Link to the backend PR for the cache design.
2. **What changed**: grouped by feature (store, filters, refresh after writes, last updated).
3. **How it was verified**: what was checked in the browser and in tests, with results. Include: returning to a list within TTL makes no new request; filters show only assigned warehouses; list refreshes after the user's own movement.
4. **Known limits and next steps.**

Keep the PR clean: no unrelated changes, no commented-out code, no `console.log` leftovers.

## Commands (real, dari `package.json`)

- Dev server: `npm run dev` (Nuxt dev server)
- Build: `npm run build`
- Preview build: `npm run preview`
- Type/lint check (saat ini): belum ada script lint/test di `package.json` (proyek awal Nuxt minimal).
- Test (setelah FE-11): `npm run test` (Vitest) — akan ditambahkan saat setup test.

Catatan: jalankan dari folder `projectt-fe/`. Backend harus jalan di `http://localhost:8000` (`projectt-be`, `php artisan serve`) dan sudah di-seed.

## Tests

Where the project has a test setup, cover at least:

- Store returns stored data within the TTL without a new request, and refetches after the TTL.
- Different filters, page, or per_page use different store entries.
- Store is cleared when the user logs out or changes.
- Warehouse filter lists only assigned warehouses.
- After a successful movement or transfer, the list is refetched.
- "Last updated" reflects `fetchedAt`.

Find the real test, lint, and dev commands in `package.json` / the README. Do not assume them.

## AI usage log

The owner keeps `AI-LOG.md` and it must be truthful.

- Record: tool used, the prompt, the relevant output, what the owner checked, and what the owner changed or rejected.
- The agent may help format log entries, but must not invent prompts or outputs that did not happen.
- Output that was not verified by running it or reading it carefully must be marked as unverified.

## Do not

- Do not generate whole features in one step without explanation.
- Do not weaken a hard rule to make a test pass.
- Do not add dependencies beyond what the task needs.
- Do not touch files unrelated to the current task.
