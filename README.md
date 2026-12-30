# Built-in browser

A right-sidebar browser panel for the current Session. The user and the agent
share one active tab in a headless Chromium instance. It starts on demand:
new Sessions do not open the panel or start Chromium.

## Panel

- The toolbar starts collapsed. Choose **More** to show file pickers, navigation, live view and other controls. Your browser remembers this preference.
- Enter any `http(s)` URL in the address bar and press **Go** (or Enter) to open it.
- Choose an HTML file from the current workspace in the **Open HTML in sidebar** selector to preview it, with its relative CSS, JavaScript, images, and other assets served from the workspace.
- Use the separate **Open HTML in new tab** picker to open a file directly in your own browser without replacing the shared page or starting a remote Chromium instance. Allow pop-ups if prompted. The independent tab does not mirror input or auto-reload. Only the selected document and allowed static assets under its directory are served. Parent directories, symlinks, hidden files and other HTML documents are not accessible. The tab runs in a sandbox with an isolated origin, so features requiring same-origin storage may not work.
- Direct preview links are private. They expire after two hours or when the Session is archived, stopped or disposed of, or the plugin unloads. Up to eight links per Session and 128 overall are retained, oldest first for eviction. To refresh an expired page, select the file again.
- While a selected file is loading (large HTML files can take a few seconds), the selector keeps showing that file and the panel shows a loading state instead of silently falling back to the previous selection.
- Open the panel yourself from the right-sidebar **Built-in browser** guide entry. The agent can still reveal and focus it automatically when it opens a page with `builtin_browser_open`.
- The panel shows live screencast frames of the shared page. Click the picture to click at that point in the page, press and drag to select text or drag sliders, scrollbars and custom controls, use the mouse wheel to scroll, and type directly (including paste and IME composition) while the picture has focus. Right-click is forwarded to the page instead of opening the panel's own menu. Native HTML5 drag-and-drop works through the same real mouse path.
- **Back**, **Forward**, and **Refresh** control the shared page. The right-sidebar refresh shortcut also reloads it.
- **Pop out live view** opens the same shared browser's live picture in a separate browser tab (about:blank, standalone HTML). The pop-out receives frames from the panel and forwards its press/drag, wheel and keyboard input through the panel to the same Chromium page, so it stays in sync with the sidebar and agent actions. If the DSH page closes or the panel unloads, it shows a disconnected state.
- **Open in new tab** opens the current page address in an independent browser tab (`noopener,noreferrer`); for a workspace HTML file it opens the current preview URL. That tab is a normal separate browser instance and is not synced with the built-in browser.
- The screencast pauses about 5 seconds after the last frame request (for example while the panel is hidden or no viewer is open) to save CPU. The next frame request — panel visible again or the pop-out reopened — starts it automatically. Agent screenshot tools use a separate capture path and are not affected by the pause.
- **End** stops this Session's Chromium process, clears the page state and file preview token, and returns the panel to its empty state. Closing this panel's sidebar tab also ends the browser; switching Sessions does not.
- Editing workspace source files reloads a local page (a workspace HTML file or a `localhost` URL) automatically.
- When the backend needs to show the panel (for example after an agent opens a page), the tab is opened and focused automatically for the on-screen Session.

## Shared tabs and recovery

- A user-initiated link inside the shared browser can open a new managed tab. Automatic switching requires a recent interaction, a matching opener and a web address (HTTP or HTTPS). The limit is eight managed tabs per Session; reaching it does not close other tabs. When several tabs are available, switch by tab rather than URL: two tabs may show the same address. Browser history belongs to each individual tab.
- Closing the selected tab returns control to a surviving parent or another managed tab. Use **End** to close the last tab and end the shared browser. The agent can list the tab IDs without switching tabs.
- The independent HTML picker and **Open in new tab** use your own browser. Those tabs are not part of the shared browser. **Pop out live view** mirrors the shared tab and is not a separate target either.
- A loaded document is not necessarily a visible frame. With a viewer waiting for the first frame, the Host can bring the selected page to the front and retry the stream up to twice. If this fails, it may show a static preview with a warning. A page that already has a frame can stay still indefinitely without triggering that timer.
- If the picture stalls, try recovering the live view first. Recovery does not reload the document or repeat a click. A manual page reload can discard unsaved input. Do not retry an action with side effects until you have checked whether it already succeeded.
- Ending the Session's browser closes all of its shared tabs. The idle retention policy preserves a target to reopen, not an entire tab set or a snapshot of unsaved form data.

## Live refresh rate

In the plugin configuration, set `maxFps` to an integer from 1 to 30 (default: 4). The panel and its live pop-out share this polling limit. It does not affect independent tabs or agent screenshots. The actual frame rate depends on page updates, network latency and Host load. Higher limits can increase CPU and network use.

## Browser manager

The left sidebar has a global **Browser manager** icon (`builtin-browser-manager`).
It opens a main-column page that does not depend on the current Session and lists
the union of Sessions with a built-in browser page state and Sessions with a live
Chromium page. Each entry shows the Session title (falling back to a short
Session id) and workspace basename when available, the page title (falling back
to the target address or workspace file path), the current address, the original
target (URL or workspace-relative HTML path), badges for Chromium (running, or
stopped with the page retained), Agent (running or idle), and right-sidebar panel
(open or closed), plus the last known browser activity time when available. Only
real browser activity or opening a page updates that time; listing never does.

Running entries sort first, then the remaining entries by most recent
activity/opening time. The page refreshes automatically about every two seconds
and has a manual refresh button. Loading, empty and in-flight states are shown,
and a failed request keeps the last list on screen with the error and a retry
action; an older response cannot overwrite a newer one.

Each entry can open its Session (**Open session**) or close that Session's
browser (**Close**, reusing the Session-level `/builtin-browser` `close`
endpoint). **Close all running** asks for confirmation first, then closes only
the entries whose Chromium is currently running, one by one, refreshes when
finished, and reports any per-entry failure instead of hiding it. The empty state
points to the right-sidebar **Built-in browser** entry.

The manager uses the same owner-only `/builtin-browser` Connection RPC with a new
`list` endpoint that needs no `sessionId`; existing Session endpoints are
unchanged. A list request is read-only with respect to Chromium: it does not
start Chromium, call `ensureLive`, touch the live page, or reset the retention
timer.

## Agent tools

- `builtin_browser_open` — open an `http(s)` URL or a workspace-relative `.html` file; the panel switches to it.
- `builtin_browser_close` — end the browser, clear the page state and preview token, and leave the panel empty. Idempotent; returns a clear result when nothing was open.
- `builtin_browser_status` — report `pageOpen`, `panelOpen`, `mode`, `target`/`url` or `filePath`, `title`, `currentUrl`, `openSeq`, `closeSeq`, `lastOpenedAt`, and `lastClosedAt`. Never starts Chromium. `panelOpen` comes from the panel's RPC mount/unmount reports and heartbeat, not from guessing; a missing report expires after 90 seconds.
- `builtin_browser_tabs` — `list` the Session's managed tabs, `switch` or `close` by `tabId`, or `recover` the active view. Use the ID from a fresh list, not a title or URL. `list` does not launch Chromium. Use `builtin_browser_status` to inspect the browser, panel and frame health before taking action.
- `builtin_browser_history` — `reload`, `back`, or `forward` within the selected tab.
- `builtin_browser_click` — real mouse click by CSS selector or visible text (optional `nth` and mouse button). Text clicks first try semantic clickable candidates (buttons, links, labels, roles, `onclick`, `tabindex`, etc., matching visible text, `value`, `aria-label`, `title`, or `placeholder`). If no candidate matches, the click falls back to the visible text itself anywhere in the main document, even without a semantic ancestor or `cursor:pointer`; the click point is the matched text's own box (or the smallest matching element when text spans nodes), not a large container's center. `nth` is 1-based over deduplicated visible targets; an out-of-range `nth` is an error (never silently clamped). The selector branch also errors when no match is visible or `nth` is out of range. Before dispatching, the point is verified against the viewport, `disabled`/`aria-disabled`, and `document.elementFromPoint` occlusion; if the check fails, no mouse event is sent. The check confirms the event target, not that the page reacted.
- `builtin_browser_drag` — real mouse drag from a start point to an end point (press, a series of interpolated moves, release). Identify each endpoint by CSS selector, by visible text (optional 1-based `nth`, same matching as `builtin_browser_click`), or by viewport coordinates; choose `steps` (1–100, default 12) and `button` (`left`/`right`/`middle`, default `left`). Use it to select text, drag sliders/scrollbars, drive custom `mousedown`/`mousemove` controls, or trigger native HTML5 drag-and-drop. The start must be visible, enabled, inside the viewport and not covered; the drop target must be visible, inside the viewport and not covered, but may be disabled because disabled drop zones can still receive drops. Both element endpoints must be visible in the viewport at the same time after scrolling. Success means the mouse events were sent and the target point checks passed, not that the page accepted the drag or drop.
- `builtin_browser_inspect` — read-only DOM lookup by CSS selector or visible text (exactly one). Returns up to 20 matches with tag, id, class, role, `aria-label`, text, `visible`, `cursor`, `pointer-events`, `disabled`, a heuristic `clickable` flag, and a `builtin_browser_click`-compatible CSS selector plus whether that selector is unique. Text queries search the whole main document, not just click candidates, and list visible matches before hidden ones; selector queries may return hidden elements with `visible:false`. `clickable` is only a heuristic (semantic tag/role/attributes or `cursor:pointer`), not a promise that a runtime listener exists. No iframe or shadow DOM support.
- `builtin_browser_fill` — fill inputs, textareas, selects, contenteditable fields, and checkboxes/radios by selector, label, or placeholder; dispatches `input`/`change`.
- `builtin_browser_press` — send a key or combo such as `Enter`, `Tab`, `Escape`, `ArrowDown`, or `Control+A`.
- `builtin_browser_scroll` — scroll the page, or scroll an element into view.
- `builtin_browser_wait` — wait for a selector or visible text, with a timeout. Text comparison normalizes whitespace runs, while still checking the page's rendered visible text (not only click candidates).
- `builtin_browser_read` — read the shared page's title and visible text.
- `builtin_browser_screenshot` — capture a PNG of the shared page.

Tools act on the current Session's page only. Page content is untrusted. After
`builtin_browser_close` (or the panel's End button), `builtin_browser_read`
reports that no page is open and the other page tools ask you to open a page
first with `builtin_browser_open`.

## User panel actions and session notices

When the user opens or closes a page from the panel (address bar, file picker,
End, or closing the panel tab), the Host debounces for 300 ms and injects one
user-role notice into the live agent for that Session. The notice lists the
event(s), target (URL or file path), `pageOpen`, `openSeq`, and `closeSeq`, marked
as untrusted data for the next admitted step. Agent calls to
`builtin_browser_open`/`builtin_browser_close` update state but do not inject a
notice. If no live agent exists for the Session, the notice is skipped.

Notices coalesce while they are still waiting in the Agent's inbox (for example
while the agent is idle between turns): each later panel action replaces the
pending notice in place and merges its events, so the next turn sees at most one
notice carrying the latest state and sequence numbers instead of one stale
notice per action. Once the agent has claimed a notice, a later action starts a
fresh notice for the following step or turn. Notices never wake an idle agent.
On plugin load, still-pending browser notices from an earlier plugin instance are
discarded because no browser page survives a reload.

## Cleanup

- Closing (agent tool, panel End, closing the panel tab, or archiving the Session) stops Chromium, removes its temporary profile directory, clears the screencast frame cache, preview token, and reload timer, and closes the workspace watcher once no open Session uses that workspace.
- Page lifecycle operations (open, close, and history actions) are serialized per Session: a close issued during a slow open waits for that open, and a new selection is opened after the close, so the final page state matches the order of user actions. A failed open restores the previous page state and reports the error to the panel.
- Screenshot images are saved through the Host's shared attachment service and remain there under DSH's own management. Closing the browser, archiving the Session, or unloading the plugin does not delete screenshot attachments, so screenshots already referenced by Session history stay readable.
- Session archive/disposal fallback listeners cover `workspace/session-archived`, `workspace/session-stop`, and `session/disposed`. `agent/disposed` is deliberately not used to close a browser that is still in use; it only starts a fresh retention window.
- The browser stays open while its Session's Agent is running. Once the Agent is idle, the 2-hour idle timer only stops Chromium; the page target remains until an explicit close or archive. Reopening the panel re-launches Chromium for the saved target.

## Notes and limitations

- The browser runs headless on the Host with a fresh temporary profile per Session; it does not share the user's own browser cookies or logins. One Chromium process is kept per Session while the panel is polling, tools are in use, or the Session's Agent is running, and for about 2 hours after the Agent becomes idle without browser activity; it is also closed on an explicit close, Session archive/disposal, or plugin teardown.
- The viewport is fixed at 1280×800 and the panel scales the live picture to fit. Pointer input on the live picture (panel and pop-out) is sent as a real press → throttled moves → release sequence into the shared page, so text selection, sliders, scrollbars, custom `mousedown`/`mousemove` controls, pointer-event handlers, and native HTML5 drag-and-drop all work; `builtin_browser_drag` uses the same path. Moves are coalesced to the latest position, the release is still delivered when the pointer leaves the picture or the window loses focus, and modifiers (Alt/Ctrl/Meta/Shift) are forwarded. This uses the main document only: iframe and shadow DOM content are not inspected or targeted by selector/text tools, dragging files in from the desktop is not supported, HTML5 `dataTransfer` files are not injected, and browser downloads, native dialogs, and Firefox/Chrome extension APIs are not exposed.
- Chromium now starts without `--hide-scrollbars`, so native scrollbars are rendered in the shared page and their thumbs can be dragged in the live picture (and in screenshots). This is a deliberate change: hiding scrollbars made scrollbar dragging impossible. As a result, scrollbars take up viewport width and appear in screenshots.
- The popped-out live view is a mirror of the sidebar panel: it needs the DSH page and panel open to receive frames, and it reuses an existing viewer tab with the same Session name when opened again. Closing the DSH page leaves it showing a disconnected state.
- Keyboard input covers normal keys, modifiers, paste, and composed text; a standalone page can still have its own focus or shortcut behavior.
- Workspace HTML previews are served through an unguessable per-page token and cannot escape the workspace. The shared page no longer uses an iframe, so external sites' `X-Frame-Options`/CSP no longer block display.
- The host resolves Chromium from the `chromiumPath` bundle config, `DSH_BUILTIN_BROWSER_CHROMIUM`/`CHROMIUM_PATH`, or common system paths.
