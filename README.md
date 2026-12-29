# Urban RPG

A browser game in plain JavaScript with three.js (in `vendor/`, no build step). So far: a flat blank world and the World Builder.

Run it with any static server, e.g. `serve.ps1` on Windows, then open http://127.0.0.1:8790/.

- `main.js`: renderer, camera, the placed map, and what the World Builder is given to work with
- `editor.js`, `editor.css`, `ui.js`: the World Builder (brought over from the Tornado game, without its models)
- `models.js`: every model the World Builder can place. Empty; how to add one is at the top of the file
- `world.js`, `sculpt.js`: the ground, and what the terrain, paint and water brushes do to it
- `roads.js`, `furrows.js`: drawn roads and ploughed fields
- `map.js`: the map the game starts with (a World Builder save)
