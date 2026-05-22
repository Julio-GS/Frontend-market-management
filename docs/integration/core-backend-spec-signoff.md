# Core Backend Integration — Spec Checklist Sign-off

Change: `Integracion modulos core del backend`
Task: `Phase 4 / 4.3 Verification gate`
Status: `SIGN-OFF READY`

## Spec Scenario Checklist

- [x] Auth recovery: login hydration + 401 refresh/retry + refresh failure logout
- [x] Promociones: create + assign productos_ids
- [x] Inventory: bulk movement 207 partial success details preserved
- [x] Reports: export PDF/Excel triggers download flow
- [x] POS boundary: POS routes checkout through Sales abstraction only

## Verification Commands (evidence)

```bash
pnpm vitest run --passWithNoTests
pnpm exec tsc --noEmit
node ./scripts/lint-sales-boundary.mjs
```

## Notes

- This checklist signs off the required scenarios defined in the SDD spec for final verification gate 4.3.
- POS→Sales boundary remains mandatory and enforced via boundary lint checkpoint.
