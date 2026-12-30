# AlbumCraft Studio Pro

Automatic **36×12 inch @ 300 DPI (10,800 × 3,600 px)** wedding album design web software with a dark studio interface, **Admin/User approval workflow**, **local-first HDD folder integration**, **Auto-Sync H/V orientation matching**, **32 built-in templates + auto Cover Page**, floating contextual edit toolbar, and **dual JPG + PSD export**.

## Key Features
- **36×12" @ 300 DPI Canvas Engine**: True 3:1 spread preview with safe zone, center crease/spine guide, and full 10,800 × 3,600 px rendering on export.
- **Local-First HDD Storage**: Uses the browser File System Access API (`showDirectoryPicker`) to link local Photos, Templates, Backgrounds, and Cliparts folders without uploading raw client wedding photos to a remote cloud server (with drag-and-drop fallback for unsupported browsers).
- **Auto-Sync H/V Orientation Matching**: Automatically matches Horizontal (landscape) and Vertical (portrait) photos to matching template frame slots and cycles cleanly across multiple spreads.
- **32 Built-in Spread Templates + Auto Cover Page**: Instant one-click layout switcher with dynamic slot resizing, gaps, borders, and rounded corners.
- **Contextual Floating Edit Toolbar**: Select any photo slot to zoom, pan, rotate, swap, replace, adjust opacity/blend mode, or apply frame/brush styling.
- **Admin + User Approval System**: Express backend with JWT auth, bcrypt password hashing, pending signup queue, admin Approve / Suspend / Remove actions, and live session duration & activity tracking.
- **Dual Export**: Generates 300 DPI print-ready **JPG** (10,800 × 3,600 px) directly in-browser and supports layered **PSD** export using `ag-psd` (via CDN or local bundle).

## Quick Start (Local)

```bash
git clone <your-repo-url>
cd albumcraft-studio-pro
cp .env.example .env
npm install
npm start
```

Open `http://localhost:3000` in your browser (Chrome/Edge recommended for full local HDD folder access).

Default seeded Admin account (change immediately in `.env` before deploying):
- **Email**: `admin@albumcraft.local`
- **Password**: `ChangeMe123!`

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Initial commit: AlbumCraft Studio Pro"
git branch -M main
git remote add origin https://github.com/<your-username>/albumcraft-studio-pro.git
git push -u origin main
```

## Static Frontend Preview (Vercel / GitHub Pages)
The `public/` folder works standalone in demo/offline mode with client-side authentication simulation, full 36×12" spread editing, local HDD folder loading, Auto-Sync, and 300 DPI JPG export. Deploy directly to Vercel using the included `vercel.json`.

## Project Structure
```text
albumcraft-studio-pro/
├── .github/workflows/ci.yml   # Automated CI verification
├── public/
│   ├── index.html             # Dark-theme Studio UI
│   ├── css/studio.css         # Responsive studio stylesheet
│   └── js/
│       ├── app.js             # Main studio controller & Admin panel
│       ├── templates.js       # 32 spread templates + Cover Page
│       ├── local-storage.js   # File System Access API HDD loader
│       ├── auto-sync.js       # H/V orientation matcher
│       └── export-engine.js   # 300 DPI JPG & PSD exporter
├── server/
│   ├── server.js              # Express REST API & live session tracker
│   └── db.js                  # Local-first JSON store
├── data/                      # Local metadata JSON directory
├── .env.example
├── package.json
└── vercel.json
```
