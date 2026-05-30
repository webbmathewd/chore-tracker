# Chore Tracker

A family chore tracking app built with React, Express, and SQLite. Kids mark chores as done, parents approve them via a PIN-protected dashboard. Supports per-chore step-by-step checklists, daily earnings tracking, and a weekly summary.

## Features

- **Kid view** — mark chores done, track daily earnings toward a $20 cap, video game unlock banner, expandable step-by-step checklists
- **Parent view** — approve or reject submissions, view weekly earnings, manage the chore list (add/edit/delete with custom steps), change PIN, reset the week
- **Shared state** — all data lives in a SQLite database so every device sees the same thing in real time

---

## Option 1: Run locally on your computer

Good for trying it out or active development.

**Prerequisites:** [Node.js 22+](https://nodejs.org)

```bash
git clone https://github.com/webbmathewd/chore-tracker.git
cd chore-tracker
npm install
npm run dev
```

Open `http://localhost:5173`. The Express API runs on `:3001` and Vite proxies `/api` requests to it automatically.

The SQLite database (`chore-tracker.db`) is created automatically on first run and seeded with a default chore list. Default parent PIN is `1234`.

---

## Option 2: Run in production on your computer

Builds the React app and serves everything from a single Node process.

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3001`.

---

## Option 3: Run on a Raspberry Pi (headless, always-on)

This is the recommended setup for a household where multiple devices need access. Tested on a Raspberry Pi 4/5 running Raspberry Pi OS Lite 64-bit.

### 1. Install Docker on the Pi

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

Log out and back in for the group change to take effect.

### 2. Copy the project to the Pi

```bash
rsync -av --exclude='node_modules' --exclude='*.db' --exclude='.env' \
  /path/to/chore-tracker/ pi@your-pi.local:~/chore-tracker/
```

### 3. Start the app

```bash
ssh pi@your-pi.local
cd ~/chore-tracker
docker compose up --build -d
```

The app runs on port `3001`. Access it at `http://your-pi.local:3001` from any device on your network.

SQLite data is stored in a Docker named volume (`chore_data`) and survives restarts and rebuilds.

### Deploying updates

If you cloned the repo on your Mac and use the included deploy script:

```bash
./deploy.sh
```

This rsyncs the latest files to the Pi and triggers a rebuild automatically.

---

## Option 4: Expose to the internet with Cloudflare Tunnel

If you want to access the app from outside your home network without opening ports on your router, [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) is the cleanest free option. It makes an outbound-only connection — nothing is exposed directly.

### 1. Set up a tunnel

- Go to [Cloudflare Zero Trust](https://one.dash.cloudflare.com) → Networks → Connectors → Add a tunnel
- Name it, copy the tunnel token
- Configure the public hostname: `yourdomain.com` → `http://chore-tracker:3001`

### 2. Add the token to the Pi

```bash
echo "TUNNEL_TOKEN=your_token_here" > ~/chore-tracker/.env
```

### 3. Start the full stack (app + tunnel)

```bash
docker compose up --build -d
```

The `docker-compose.yml` includes a `cloudflared` container that picks up the token automatically and connects the tunnel. Your app will be reachable at the public hostname you configured in Cloudflare.

---

## Configuration

| Setting | Default | How to change |
|---|---|---|
| Parent PIN | `1234` | Parent dashboard → Settings → Change PIN |
| Daily earnings cap | `$20` | Edit `DAILY_MAX` in `src/utils.js` |
| Server port | `3001` | Set `PORT` environment variable |
| Database path | `chore-tracker.db` | Set `DB_PATH` environment variable |

---

## Tech stack

- **Frontend:** React 18, Vite
- **Backend:** Express 4, better-sqlite3
- **Deployment:** Docker Compose, Cloudflare Tunnel
