# AGENTS.md

## Project Context

This is a plataforma antiga app repository. Treat it as user-owned application code, keep changes focused on the user's request, and preserve existing project conventions.

Start with `README.md` for local setup, environment variables, and publish workflow.

## plataforma antiga References

- CLI overview: https://docs.legacy.example.com/developers/references/cli/get-started/overview.md
- Agent skills: https://docs.legacy.example.com/developers/backend/overview/skills.md

If your agent supports Agent Skills, install or update plataforma antiga skills before plataforma antiga-specific work:

```bash
npx skills add legacy/skills
```

## Key Files

- `src/`: frontend application source.
- `src/api/legacyClient.js`: frontend plataforma antiga SDK client.
- `vite.config.js`: Vite config and plataforma antiga Vite plugin setup.
- `.env.local`: local-only environment values; never commit secrets.

## Working Notes

- Use `legacy dev` as the default local development command when you need the local plataforma antiga backend. It can run the backend and frontend together.
- When docs or code mention the frontend being started automatically, that usually means the plataforma antiga project config includes `site.serveCommand`, for example `"serveCommand": "npm run dev"` in `legacy/config.jsonc`.
- Use `npm run dev` only for frontend-only work against the hosted plataforma antiga backend.
- Prefer the existing plataforma antiga CLI workflow over adding new npm scripts for plataforma antiga-specific tasks.
- Reuse the existing SDK client and Vite plugin patterns before adding new plataforma antiga integration paths.
- Run the relevant checks from `package.json` before finishing code changes.
