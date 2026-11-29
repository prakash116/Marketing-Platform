## Ticket

TKT-

## What changed

<!-- One or two sentences. Link the design or spec if there is one. -->

## Screenshots

<!-- Light and dark. For UI changes include a 390px mobile capture. -->

| Light | Dark |
| ----- | ---- |
|       |      |

## Checklist

- [ ] Verified in light and dark mode
- [ ] Verified at 390px mobile width
- [ ] Tests added or updated (`pnpm test`, `pnpm test:e2e` where relevant)
- [ ] `pnpm lint` and `pnpm typecheck` pass locally

## Security checklist

Tick every line, or say why it does not apply. "N/A" with a reason is a fine answer.

### Auth and access control

- [ ] Every new route states whether it is public, and non-public ones are behind the auth guard
- [ ] Any query touching a user-owned row is scoped by the owner (`ownedWhere`), not filtered after loading
- [ ] A resource that is not yours answers 404, not 403 (a 403 confirms the id exists)

### Input validation

- [ ] Every new body, query and param has a Zod schema; unknown fields are stripped
- [ ] Ids are validated as cuid; any new page size is within `MAX_PAGE_LIMIT`
- [ ] No raw SQL built from interpolated values (`$queryRaw` needs parameters)

### Secrets and configuration

- [ ] No secret, token, key or real customer data in the diff (CI runs gitleaks, but check)
- [ ] New env vars are in the Zod env schema **and** in the matching `.env.example`
- [ ] A new variable that must never reach the browser is NOT named `NEXT_PUBLIC_*`

### Output and logs

- [ ] No private field (`phone`, `email`, `panEncrypted`, `upiId`, `dateOfBirth`, tokens) on a public route
- [ ] Nothing newly logged could contain a credential, OTP or PII (extend the pino redact list if unsure)
- [ ] No `dangerouslySetInnerHTML`; user-supplied URLs go through `safeExternalHref`

### Frontend specifics

- [ ] No new inline `<script>` without the request nonce (it will be blocked by the CSP)
- [ ] New third-party origins are added to the CSP in `src/config/security-headers.ts`
- [ ] Tokens are not written to `localStorage`, `sessionStorage` or a non-httpOnly cookie
