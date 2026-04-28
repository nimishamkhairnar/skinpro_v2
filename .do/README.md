# DigitalOcean Deployment

App spec + one-click deploy script for hosting **skin-score.app** on DigitalOcean App Platform.

## Files

- **`app.yaml`** — Full App Platform spec. Auto-deploys on every push to `main`.
- **`deploy.ps1`** — Idempotent deploy script (creates app on first run, updates it after).

## One-time setup

### 1. Create a DigitalOcean API token

1. Go to https://cloud.digitalocean.com/account/api/tokens
2. Click **Generate New Token**
3. Name: `skin-score-deploy`, Scopes: **Read + Write**, Expiry: 1 year
4. Copy the token (starts with `dop_v1_...`)

### 2. Run the deploy

From the repo root (`e:\project1L\skinpro\project1`):

```powershell
.\.do\deploy.ps1 -Token "dop_v1_xxxxxxxxxxxxxxxxxxxxxxxx"
```

First run takes ~5 min (clones repo, builds, deploys). You'll get a URL like
`https://skin-score-abc123.ondigitalocean.app`.

### 3. Point name.com DNS at the app

After deploy, the script prints DNS records DO needs. At name.com → **Manage DNS** for
`skin-score.app`, add either:

| Record  | Host | Value                                  |
| ------- | ---- | -------------------------------------- |
| ALIAS   | `@`  | `<your-app>.ondigitalocean.app`        |
| CNAME   | `www`| `<your-app>.ondigitalocean.app`        |

If name.com doesn't allow ALIAS for the apex (`@`), use **A record** with the IP DO shows
in the Domains panel instead.

DNS takes 5 min – 1 hr to propagate. SSL (Let's Encrypt) auto-issues within ~10 min after.

## Adding real env-var secrets

Edit `app.yaml`, uncomment the encrypted blocks under `envs:`, fill real values:

```yaml
- key: JWT_SECRET
  scope: RUN_TIME
  type: SECRET
  value: "your-real-jwt-secret"
```

Then re-run:

```powershell
.\.do\deploy.ps1 -Token "dop_v1_..."
```

## Costs

- Default instance: **`apps-s-1vcpu-0.5gb`** = **$5/mo** (40 months on $200 credit)
- Bump to `apps-s-1vcpu-1gb` ($12/mo) if Next.js + MediaPipe build OOMs
- Plus **GitHub Student Pack** = extra $200 DO credit (https://www.digitalocean.com/github-students)

## Auto-deploy

`deploy_on_push: true` is set in `app.yaml`, so every `git push origin main` triggers
a fresh build + deploy automatically. No need to re-run the script after the initial setup.
