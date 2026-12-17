# Deploying the Finance Tracker frontend to Netlify

This project is configured for a Netlify frontend-only deployment.

## Netlify settings

The `netlify.toml` file already contains the deployment configuration:

- Build command: `pnpm --filter @workspace/finance-tracker build`
- Publish directory: `artifacts/finance-tracker/dist/public`
- Node.js: 22
- `PORT=8888`
- `BASE_PATH=/`

## Deploy

1. Extract this ZIP file.
2. Upload the project to a GitHub repository, keeping `netlify.toml`, `pnpm-lock.yaml`, and `pnpm-workspace.yaml` at the repository root.
3. In Netlify, choose **Add new project → Import an existing project** and select that GitHub repository.
4. Keep the detected settings from `netlify.toml` and deploy.

This deploys the frontend only. It does not deploy the Express API or database. Any screen or action that requests backend API data will need a separately hosted API to function; a successful static deployment does not make those backend features work automatically.
