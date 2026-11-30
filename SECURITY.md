# Security Policy

## Scope and Trust Model

`dsh-agy-quota` is a **local, read-only** DeepSeek Harness (Cordis) plugin:

- It discovers only local Windows `agy.exe acp --worker` processes listening on `127.0.0.1`.
- It sends read-only loopback RPC requests (`RetrieveUserQuotaSummary`, `GetUserStatus`) with an empty CSRF token and performs no OAuth login or remote network requests.
- Host-side allowlist projection (`quota-core.mjs` / `probe.mjs`) strips arbitrary response fields so credentials, tokens, emails, and raw account payloads never leave the Host process or reach the browser UI.

## Reporting a Vulnerability

If you discover a security issue, please report it via GitHub Security Advisories or open a minimal issue at <https://github.com/zhw5594966/dsh-agy-quota/issues> without posting personal tokens or sensitive logs.
