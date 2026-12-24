# Built-in browser

A right-sidebar browser panel for the current Session, backed by one real
headless Chromium page that the user and the agent share. It starts on demand:
new Sessions do not open the panel or start Chromium.

## Panel

- Enter any `http(s)` URL in the address bar and press **Go** (or Enter) to open it.
- Choose an HTML file from the current workspace in the **Workspace HTML file** selector to preview it, with its relative CSS, JavaScript, images, and other assets served from the workspace.
- While a selected file is loading (large HTML files can take a few seconds), the selector keeps showing that file and the panel shows a loading state instead of silently falling back to the previous selection.
- Open the panel yourself from the right-sidebar **Built-in browser** guide entry. The agent can still reveal and focus it automatically when it opens a page with `builtin_browser_open`.
- The panel shows live screencast frames of the shared page. Click the picture to click at that point in the page, use the mouse wheel to scroll, and type directly (including paste and IME composition) while the picture has focus.
- **Back**, **Forward**, and **Refresh** control the shared page. The right-sidebar refresh shortcut also reloads it.
- **Pop out live view** opens the same shared browser's live picture in a separate browser tab (about:blank, standalone HTML). The pop-out receives frames from the panel and forwards its pointer, wheel and keyboard input through the panel to the same Chromium page, so it stays in sync with the sidebar and agent actions. If the DSH page closes or the panel unloads, it shows a disconnected state.
- **Open in new tab** opens the current page address in an independent browser tab (`noopener,noreferrer`); for a workspace HTML file it opens the current preview URL. That tab is a normal separate browser instance and is not synced with the built-in browser.
- **End** stops this Session's Chromium process, clears the page state and file preview token, and returns the panel to its empty state. Closing this panel's sidebar tab also ends the browser; switching Sessions does not.
- Editing workspace source files reloads a local page (a workspace HTML file or a `localhost` URL) automatically.
- When the backend needs to show the panel (for example after an agent opens a page), the tab is opened and focused automatically for the on-screen Session.

## Agent tools

- `builtin_browser_open` — open an `http(s)` URL or a workspace-relative `.html` file; the panel switches to it.
- `builtin_browser_close` — end the browser, clear the page state and preview token, and leave the panel empty. Idempotent; returns a clear result when nothing was open.
- `builtin_browser_status` — report `pageOpen`, `panelOpen`, `mode`, `target`/`url` or `filePath`, `title`, `currentUrl`, `openSeq`, `closeSeq`, `lastOpenedAt`, and `lastClosedAt`. Never starts Chromium. `panelOpen` comes from the panel's RPC mount/unmount reports and heartbeat, not from guessing; a missing report expires after 90 seconds.
- `builtin_browser_history` — `reload`, `back`, or `forward`.
- `builtin_browser_click` — real mouse click by CSS selector or visible text (optional `nth` and mouse button).
- `builtin_browser_fill` — fill inputs, textareas, selects, contenteditable fields, and checkboxes/radios by selector, label, or placeholder; dispatches `input`/`change`.
- `builtin_browser_press` — send a key or combo such as `Enter`, `Tab`, `Escape`, `ArrowDown`, or `Control+A`.
- `builtin_browser_scroll` — scroll the page, or scroll an element into view.
- `builtin_browser_wait` — wait for a selector or visible text, with a timeout.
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

## Cleanup

- Closing (agent tool, panel End, closing the panel tab, or archiving the Session) stops Chromium, removes its temporary profile directory, clears the screencast frame cache, preview token, and reload timer, and closes the workspace watcher once no open Session uses that workspace.
- Page lifecycle operations (open, close, and history actions) are serialized per Session: a close issued during a slow open waits for that open, and a new selection is opened after the close, so the final page state matches the order of user actions. A failed open restores the previous page state and reports the error to the panel.
- Screenshot images are saved through the Host's shared attachment service and remain there under DSH's own management. Closing the browser, archiving the Session, or unloading the plugin does not delete screenshot attachments, so screenshots already referenced by Session history stay readable.
- Session archive/disposal fallback listeners cover `workspace/session-archived`, `workspace/session-stop`, and `session/disposed`. `agent/disposed` is deliberately not used so an agent reload does not close a browser that is still in use.
- The 10-minute idle timer only stops Chromium; the page target remains until an explicit close or archive. Reopening the panel re-launches Chromium for the saved target.

## Notes and limitations

- The browser runs headless on the Host with a fresh temporary profile per Session; it does not share the user's own browser cookies or logins. One Chromium process is kept per Session while the panel is polling or tools are in use, and is closed after about 10 minutes without browser activity or when the plugin tears down.
- The viewport is fixed at 1280×800 and the panel scales the live picture to fit. Firefox/Chrome extension APIs, downloads, popups, drag-and-drop, and text selection with the mouse are not forwarded.
- The popped-out live view is a mirror of the sidebar panel: it needs the DSH page and panel open to receive frames, and it reuses an existing viewer tab with the same Session name when opened again. Closing the DSH page leaves it showing a disconnected state.
- Keyboard input covers normal keys, modifiers, paste, and composed text; a standalone page can still have its own focus or shortcut behavior.
- Workspace HTML previews are served through an unguessable per-page token and cannot escape the workspace. The shared page no longer uses an iframe, so external sites' `X-Frame-Options`/CSP no longer block display.
- The host resolves Chromium from the `chromiumPath` bundle config, `DSH_BUILTIN_BROWSER_CHROMIUM`/`CHROMIUM_PATH`, or common system paths.
