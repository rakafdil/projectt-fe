# AI Log

## Frontend tickets FE-11, FE-13, and FE-14

- Reviewed the frontend ticket checklist and existing backend API contracts.
- Added role-protected, read-only movement history for auditors and low-stock results for purchasing users. Both pages use assigned warehouse filters and request fresh API data rather than keeping a long-lived client cache.
- Added a unit test confirming product-list warehouse filters only expose the signed-in user's assigned warehouses.
- Updated the API contract notes and added warehouse-scoped response types.
- Browser verification used seeded auditor and purchasing accounts. It confirmed the auditor page has no stock-writing controls, low-stock rows are below their reorder levels, assigned warehouse choices are limited to JKT-01 and SBY-01 for purchasing, and URL filters/pagination are applied.
- Backend feature tests verified movement history scope, low-stock warehouse scope, and low-stock results after a stock movement.
- No stock-changing request was sent during this verification. The four FE-12 walkthrough items remain for the user to complete without AI.
