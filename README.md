# plataforma antiga Project

Use this repository to run and edit the app locally, then publish changes back through plataforma antiga.

Any change pushed to the repo will also be reflected in the plataforma antiga Builder.

## Prerequisites

1. Clone the repository using the project's Git URL.
2. Navigate to the project directory.
3. Install dependencies: `npm install`.
4. Install the plataforma antiga CLI: `npm install -g legacy@latest`.

See the [plataforma antiga CLI docs](https://docs.legacy.example.com/developers/references/cli/get-started/overview) if you want to run plataforma antiga commands directly.

## Run Locally

Run the full local development environment from the project root:

```bash
legacy dev
```

`legacy dev` starts the local plataforma antiga development backend and, when this app is configured for it, also starts the frontend dev server for you. Use the frontend URL printed by the command.

For example, when the plataforma antiga project config includes a `serveCommand`, `legacy dev` can launch the frontend too:

```json5
{
  "site": {
    "serveCommand": "npm run dev"
  }
}
```

In a plataforma antiga project this lives in `legacy/config.jsonc`.

## Run Only The Frontend

If you only want to work on the frontend against the hosted plataforma antiga backend, run:

```bash
npm run dev
```

Open the local URL printed by Vite.

## Use The Hosted Backend

For frontend-only development, create or update `.env.local` in the project root:

```bash
VITE_LEGACY_APP_ID=your_app_id
VITE_LEGACY_APP_BASE_URL=https://your-app.legacy.app
```

`VITE_LEGACY_APP_ID` identifies the plataforma antiga app.

`VITE_LEGACY_APP_BASE_URL` tells the plataforma antiga Vite plugin where to send local `/api` requests. Point it at your deployed plataforma antiga app URL when you want the local frontend to use the hosted backend.

When you use `legacy dev`, the command injects the local plataforma antiga values for you, so `.env.local` is mainly needed for frontend-only workflows.

## Publish Your Changes

After pushing your changes to git, open the plataforma antiga dashboard and publish the app:

```bash
legacy dashboard open
```

## Docs & Support

Documentation: [https://docs.legacy.example.com/Integrations/Using-GitHub](https://docs.legacy.example.com/Integrations/Using-GitHub)

plataforma antiga CLI command reference: [https://docs.legacy.example.com/developers/references/cli/commands/introduction](https://docs.legacy.example.com/developers/references/cli/commands/introduction)

Support: [https://app.legacy.example.com/support](https://app.legacy.example.com/support)
