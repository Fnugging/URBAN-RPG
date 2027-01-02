# Urban RPG

A browser game in plain JavaScript with three.js (in `vendor/`, no build step). So far: one block of brownstones, facing each other across the street, to walk around, and the World Builder.

Run it with any static server, e.g. `serve.ps1` on Windows, then open http://127.0.0.1:8790/.

- `main.js`: renderer, camera, the placed map, and what the World Builder is given to work with
- `editor.js`, `editor.css`, `ui.js`: the World Builder (brought over from the Tornado game, without its models)
- `models.js`: every model the World Builder can place. How to add one is at the top of the file
- `shapes.js`: the drawing tools the models share, outlines and all
- `brownstone.js`: the brownstone row house with its rounded bay and iron fence, worn differently on each house: in brown brick, or, shabbier, in red stone or yellow brick (Mustard Street)
- `street.js`: the sidewalk, its corners and its bend, the manhole cover, the street lamp and the street signs that hang on it
- `subway.js`: the subway stations at Cranberry and Carp, one on either side of Cranberry Street, each with its entrance, two flights of stairs and a platform with a track along one side, a turnstile on the way, and the tunnel one of them runs on through, under the empty blocks
- `turnstile.js`: the turnstiles: paying the fare, the arms that turn as he walks through, and how often he has jumped over one without paying
- `alley.js`: the brick wall along the alley at the end of the street, and the wooden fences that close it off. The alley itself is a road with `plain` set, which has no lines
- `lamplight.js`: the light the street lamps give
- `dusk.js`: the sky and the light, always dusk
- `world.js`, `sculpt.js`: the ground, and what the terrain, paint and water brushes do to it
- `roads.js`, `furrows.js`: drawn roads and ploughed fields
- `character.js`: the characters, male or female, how they're drawn and how they move, and every hairstyle, face, hat and piece of clothing there is (what's only for NPCs so far has `extra`, or its tab in `creator.js` has `npc`)
- `npcs.js`: everyone else in the city: what they look like, and where they stand. So far, the barber
- `creator.js`, `creator.css`: the character creation menu. It lists whatever hairstyles, faces and so on `character.js` has. With N it's the NPC Designer: designs are kept in the browser, and Copy gives one's name and look for `PEOPLE` in `npcs.js`
- `graffiti.js`: the Graffiti Maker, on G: a word, a font, a nozzle and colors, and a picture of it to save
- `graffitipaint.js`: every graffiti font and nozzle (`FONTS`, `NOZZLES`), and how the paint is put on
- `graffitiletters.js`: the shapes of the letters those fonts start from
- `drawpad.js`: the Graffiti Maker's Draw page, and `brushes.js` what it paints with
- `wallpaint.js`: putting graffiti on the buildings' walls, and removing it; `graffitiworker.js` paints it in the background, and `walls.js` lists what comes with the game
- `phone.js`, `phone.css`: the player's phone, on P, with an icon for each app. How to add one is at the top of the file
- `money.js`: how much money the player has, in the top left. A game starts with $20.00, and it isn't saved yet
- `barber.js`, `shop.css`: the barber's price list, which comes up on talking to him with F, and opens the character menu with only what's being paid for. Money is taken on Finished
- `inked.js`: the wobbly ink outlines round both
- `cursor.js`: the mouse pointer, a pink triangle
- `streetmap.js`: the phone's map. It draws itself from the map being played, and takes each street's name from the signs on its corners (`names` in `models.js`). What a business or station is called when it's pointed at, and its color, is in `PLACES`
- `player.js`: the controls and the camera that follows
- `clapboard.js`: the small, worn blue house at the wall end of Cranberry Street, the main character's home, with two floors to walk round
- `walkup.js`: the corner walkup: the bodega, the hall and stairs, and a furnished flat at the top, locked for now (`FLAT_OPEN`)
- `tenement.js`: the corner tenement across the street from it, with a coffee shop to walk into
- `shopflats.js`: the brick apartment buildings round the corner from that, each with two small shops to walk into: pizza, flowers, noodles and a barber, and two empty ones. Three looks, by `seed`
- `pharmacy.js`: the red corner building at Mustard and Carp, with slate-blue corner stones and a pharmacy to walk into, its shelves empty for now
- `redcorner.js`: the red corner building on Vinegar Street, with black trim and a white corner shop to walk into, empty for now
- `greentrim.js`: the white building with green trim next to it, on Carp Street
- `reddoor.js`: the low brick house with a red door next to that
- `creamcorner.js`: the cream corner building across Carp Street from the red one, with a grocery to walk into, empty for now
- `grandflats.js`: the wide red apartment building next to that on Vinegar Street, with two shops to walk into, empty for now
- `archflats.js`: the orange flats and the red ones beside them at the far end of Carp Street; the red ones have two shops to walk into, empty for now
- `pinkcorner.js`: the big pink corner building at Carp and Vinegar, across from the barber shop, with a fire escape on each street and a black corner shop to walk into, empty for now
- `roundcorner.js`: the gray-brown building with a round tower on its corner at Carp and Mustard, across from the butcher, with a fire escape on each street and a corner shop to walk into, empty for now
- `firehouse.js`: the old red firehouse with green trim next to that on Vinegar, flats over a shop to walk into, empty for now
- `shutterflats.js`: the white flats and the brick ones on the other side of the pink building, on Carp, over two shops to walk into, empty for now, with fire escapes to climb. The big window of each has a roller shutter
- `shutters.js`: what moves those, up by day and down at night
- `stock.js` and `builder.js`: make the shapes of everything in the background, nearest first, and draw far-off things more simply, so that the game starts fast
- `balconyflats.js`: the red brick flats with black balconies at the far end of Carp Street, over two shops to walk into, empty for now, with a fire escape to climb
- `rosewalkup.js`: the narrow rose-brown flats next to those, with a tan ground floor and a fire escape to climb
- `maroonflats.js`: the plain red brick flats beside the gray corner building on Carp Street, with a maroon ground floor and no shop, and a fire escape to climb
- `archdoor.js`: the tan brick flats on Carp Street between `maroonflats.js` and the Downtown station, with a red painted ground floor, a green door in a stone arch, and a fire escape to climb
- `blackcap.js`: the red brick flats with black window caps on Cranberry, uptown of the Downtown station, over a wide shop to walk into, empty for now
- `cranberrypair.js`: the three buildings next to `blackcap.js`: yellow brick lofts over a navy shop, with a fire escape to climb, and a little two-storey red one with a white shop front. Then a two-storey brick one with a black and white striped awning. All three shops can be walked into, empty for now
- `ovalcorner.js`: the cream building with a round tower on its corner and oval windows at Cranberry and Pike, with a fire escape and a gray and orange corner shop to walk into, empty for now
- `stripecorner.js`: the red brick building with cream stripes diagonally across from it, with a fire escape on each street and two shops to walk into, empty for now
- `cranberryrow.js`: the three side by side on Cranberry at Pike, across from the cream building: the wide red lofts with two shops, the gray flats with curved balconies, and the brown one with a green cornice on the corner. Also the plain three-storey brick one with a blue shop and a black one, next to the Uptown station
- `redwalkup.js`: the bright red flats at the end of that row, against the recycling depot, with slate-blue pillars round the door and a fire escape to climb
- `garage.js`: the red garage where Carp Street turns uptown, with a garage door that says NO PARKING and rolls up. Inside is a warehouse with concrete pillars, which is going to be a recycling depot, empty for now
- `tanloft.js`: the tan brick loft building behind the cream one on Carp Street, with a tall black shop front to walk into, empty for now
- `cornerflats.js`: the corner building next to those, with a tower on the corner and a butcher shop to walk into
- `escape.js`: the fire escapes of the lofts and the corner building
- `lofts.js`: the old warehouses next to the bodega, one in red brick and one painted white, each with an empty shop to walk into. Two looks, by `seed`
- `rowhouse.js`: the narrow, two-storey red house between the corner building and the yellow brownstones
- `townhouse.js`: the flat-fronted brick houses. Four looks, by `seed` (1 to 4). Not on the map at the moment
- `doors.js`: doors that open, and the ones that lead somewhere else (Enter and Exit)
- `solid.js`: walls, steps and curbs
- `map.js`: the map the game starts with (a World Builder save)

## The look
The references for the whole game: Hey Arnold!, Mission Hill, MTV's Downtown, Tomodachi Life and PaRappa the Rapper.
- **One world:** every building, street, prop and character shares this look. Photos only guide layout and features. Everything is sized to the characters, who are about 1.7 m tall.
- **Shapes:** few, chunky and exaggerated. Buildings can lean, but windows hang straight. Bold flat colours, thick dark outlines, not much detail.
- **People:** big heads, hands and shoes, loose clothes, flat colours. Their outlines are rougher than the city's, and shift like inked animation.
- **City:** a worn, lived-in New York: stoops, bare brick on side walls. Keep the fronts plain and uncluttered.
- **Light:** always dusk, always moody, never still. Violet and navy skies, heavy shadows, and lit windows and lamps as the brightest things on the street. Windows are only ever two colours: warm yellow lit, blue dark. Each one stays as it is: window lights never blink, flicker or switch. Street lamps are a gloomy yellow-orange, each with its own pool on the ground.
- **Walls indoors:** the same in every building the camera sees into. (1) Whatever is between the camera and the room he is in is cut away. (2) The other walls of that room never fade. (3) From downstairs, the upper walls show only while the camera faces the stairs, judged from where he stands, however far off. (4) On the stairs, from the first step, and upstairs, the upper floor always shows. Stairs never fade. No special cases for single spots: change the rule instead (`player.js`).
