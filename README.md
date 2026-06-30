# xuexixiyoo blog

Vue + Express personal blog skeleton with a public, sanitized cinema search page.

## Development

```powershell
npm.cmd install --cache .npm-cache
npm.cmd run dev
```

The Vue dev server runs on `http://localhost:5173` and proxies `/api` requests to the Express server on `http://localhost:3001`.

## Cinema Search

The backend contains the cinema search source logic directly in Node.js, so it can be deployed without the local Codex skills folder:

- `wp365`: calls `https://pan.365wp.top/api/interface/search`
- `yunpan1`: uses login-cookie Discuz title search, then falls back to forum-page scanning
- shared ranking rules adapted from cinema-manager quality scoring
- public API responses are sanitized and never include cookies, internal thread URLs, encrypted tokens, or cloud share links

Create local deploy secrets from `.env.example`:

```powershell
Copy-Item .env.example .env
```

Do not commit `.env`.
