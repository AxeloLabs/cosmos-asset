# cosmos-asset

The source of truth of every logo and favicon of cosmos (the monorepo-root `axelo--cosmos-v4`), ranged `<logo>/<usage>/<file>`.

| Folder | What for |
|---|---|
| `cosmos/web/`, `cosmos/favicon/` | A web page |
| `cosmos/kde-panel/`, `cosmos/kde-window/` | The panel and the windows of KDE |
| `cosmos/dolphin-folder/`, `cosmos/colorator/` | Dolphin |
| `cosmos/vscode-menu/` | VS Code |
| `wikator/kde-panel/` | The launcher of wikator-web: the logo of cosmos in the colors of Axelo |
| `wikator/favicon/` | The tab of wikator-web: the same drawing |

Each icon of `cosmos/` exists in `dark` (for a dark background) and in `light`.

A repo of cosmos that needs a logo holds a copy in a folder named `assets`, under the same path and the same name: never a link, never a logo that is not here. `node assets.mjs sync` writes the copies and `index.html`, the page that shows every image with the modules that hold a copy of it; `node assets.mjs check` verifies them.

No logo of a design system or of Axelo lives here: they are in `ds-asset` (axelo--ds) and in `axelo-asset` (axelo--erp-v4).

`cosmos/index.html` shows the icons of cosmos at their real size; a click opens the folder of the file in Dolphin, through `cosmos/reveal/ox-reveal`.
