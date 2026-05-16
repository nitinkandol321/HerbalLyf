# GitHub + Heroku Deployment

Steps to publish this repo to GitHub and deploy to Heroku using GitHub Actions.

1. Initialize git locally (if not already):

```bash
cd /path/to/moringa
git init
git add .
git commit -m "Initial commit"
```

2. Create a GitHub repository (via web or `gh` CLI). Add it as `origin` and push:

```bash
git remote add origin git@github.com:<your-username>/<repo>.git
git branch -M main
git push -u origin main
```

3. Create a Heroku app and obtain API key (or use an existing app):

```bash
heroku create <your-app-name>    # optional, can create via dashboard
heroku auth:token                # outputs HEROKU_API_KEY
```

4. In your GitHub repository settings, go to `Settings > Secrets and variables > Actions` and add two repository secrets:
- `HEROKU_API_KEY` — your Heroku API token
- `HEROKU_APP_NAME` — the Heroku app name (e.g. `my-herballyf-app`)

5. Push to `main` to trigger the workflow. The workflow will build and push a Docker image to Heroku's Container Registry and release it.

Notes:
- The workflow expects Docker to be used; ensure your Heroku app allows container deployments.
- If you prefer a different hosting provider (Render, Fly, Vercel), I can add a workflow for that instead.
