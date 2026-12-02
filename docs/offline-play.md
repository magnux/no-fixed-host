# Offline play

On the first visit, leave the download window open until the game starts. **Ready for offline play** on the title screen means this release is stored in this browser, including all minigames, music, and artwork. Bookmark the game or use the browser’s home-screen shortcut. Return to the same address in the same browser profile to continue playing without a connection.

If the download stops, **Resume download** reuses the files already verified. **Play online instead** opens the game while installation is incomplete. Where supported, **Keep on device** asks the browser to retain its local data. Clearing the site’s data removes both the installed game and local saves. Private sessions and browser storage limits can also affect retention. The Save library can export a campaign separately.

An installed game starts immediately and checks for updates in the background. Once a complete new release is ready, open the title screen and choose **Restart to update**, or close every game tab and return later. If several tabs are open, close the others first. A failed update leaves the installed release available.

## Hosting

Use the production build on HTTPS, or localhost for development. Publish the contents of `dist/` together. The build generates `sw.js` and an offline entry document from the final output, including content hashes for the complete release. The service worker must be served from the game directory with a JavaScript content type and be allowed to revalidate. Publish updated numbered releases to the same URL. Serve named asset files and `offline-start.txt` as generated. Installation reads the game document’s response headers and preserves its security policies on offline navigation. A custom Content Security Policy must allow the static game entry, local scripts and same-origin worker. Cached files are isolated by the game’s URL scope and release; campaign saves keep their own storage and migration rules. The Vite development server bypasses installation.

With a Playwright Chromium installation, run `node --test browser-tests/offline.mjs` to exercise a cold offline campaign launch and an unplayed minigame after shutting down both the browser and the server.
