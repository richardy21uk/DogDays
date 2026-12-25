# How the code is laid out

`index.html` is built. Change the files here, then run `node build.mjs` from the folder above.

- `page.html`: the page and its menus. `css/game.css`: the original styles (newer screens keep theirs beside their code).
- `img/`: pictures. Write `{{img/name.webp}}` anywhere in the code to use one.
- `order.json`: the files that make up the game, **in the order they run**. A new file has to be added to it.
- `js/core` start-up, settings, camera, drawing, the main loop, playtest report. `js/game` rules, bots, rounds, pickups, specials, hazards with a character. `js/arena` maps and scenery. `js/art` dogs, weapons, hats, textures. `js/fx` particles, blood, weapon effects. `js/audio` sounds, music, announcer. `js/online` connection, party, leaderboards. `js/ui` menus, match display, results. `js/waves` Cat Waves: numbers, models, scenery, rules, cats, bots, drawing, screens, online.

Good to know:
- All the files share one space, so names must be unique. The build stops and names the file and line if something doesn't read.
- To do something every frame, use `onFrame((dt, t) => { ... })`.
- To add to an existing step (`startMatch`, `endMatch`, `kill`, `buildSnap` and so on), later files wrap the earlier version: `{ const b = kill; kill = function (...a) { const r = b(...a); /* more */ return r; }; }`.
- Anything the host decides and friends need to see goes out with `netEvents.push([...])` or in `buildSnap`, and comes in through `clientEvent` or `applySnap`. If that changes, raise `NET.ver` in `online/connection.js`.
