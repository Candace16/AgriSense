# CropDet web frontend

## Accounts and field notebooks

Start `python -m uvicorn agrisense.api.main:app --host 127.0.0.1 --port 8000` from the repository root using the project's API environment. Run `npm run dev` from `agrisense/web`. Both the Vite development server and local production preview forward `/api` to this backend.

Registration at `/register` creates a Farmer, Agronomist or Researcher profile. Sign in at `/login` and open `/account` for private notes, saved scan summaries and corrections. Each entry belongs to the signed-in account. Saved summaries contain text and retain their Real or Demo label. Profile type describes the user's work. All three types have the same access to their own notebook.

Accounts, entries and expiring sessions use the API's SQLAlchemy database, configured with `DATABASE_URL`. The default local database is `agrisense.db` in the API working directory. For a hosted web build, serve the site over HTTPS and forward `/api` to FastAPI on the same origin. Set `VITE_API_URL` at build time if using a separate same-site API origin, and add the exact frontend origin to `ALLOWED_ORIGINS`.

## Frontend tooling

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

Phone registration uses Twilio Verify. Configure these server-side environment variables before starting FastAPI:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_VERIFY_SERVICE_SID` for an SMS-enabled Verify service

Enter phone numbers in international format (for example, with +91 for India). New accounts require a successful provider verification check. Existing email accounts can still log in. Phone password resets also require a fresh verification code. Keep provider credentials out of the frontend.
