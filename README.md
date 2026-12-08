# NOROSHI Tournament Bracket

A static, no-build bracket site (HTML/CSS/JS) themed on the NOROSHI crest. Works on GitHub Pages.

## Put it online
1. Create a GitHub repo (e.g. `noroshi-bracket`) and upload everything in this folder.
2. Repo **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)`** → Save.
3. After a minute it's live at `https://<your-username>.github.io/noroshi-bracket/`.

## Run the tournament
Open the site with `?edit` on the end (`.../noroshi-bracket/?edit`) — that is the host view.
- **Enter names** – type names straight into the first-round slots (Enter jumps to the next one). Leave a slot empty for a BYE. Title and subtitle are editable in this mode. Press **Done** when finished.
- **Bracket size** – 4 / 8 / 16 / 32 players. **Paste list** fills the bracket from a list (one name per line).
- **Click a name** to advance that player to the next round.
- **Copy share link** – copies a link with the whole bracket inside it. Anyone can open it (view only). Re-copy after changes.
- **Export JSON** – to make the bracket the default for the public site, paste the output over `bracket.json` and commit.
Host changes are kept in your own browser until you share or export.

## Files
- `index.html`, `style.css`, `app.js` — the site
- `bracket.json` — title, players and results (edit by hand or via Export)
- `assets/logo.png` — crest
