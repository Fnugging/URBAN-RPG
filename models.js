// ---------- Everything the World Builder can place ----------
// Each model is one entry in MODELS:
//
//   crate: {
//     name: 'Crate', category: 'Street props',   // the heading it's listed under in the World Builder
//     build: ({ seed, wear }) => combine([       // its shape, in metres, standing on y = 0
//       { geo: new THREE.BoxGeometry(1, 1, 1), color: 0x9a6b3f, pos: [0, .5, 0] },
//     ]),
//   }
//
// Optional: search: 'box wooden' (other words that find it), rooted: true (stands on y = 0 even when tilted, for buildings
// and trees), row: 7 (a row house exactly 7 m wide, front to +z: it snaps to the side of others of its kind),
// join: { sidewalk: [[0, 5]] } (snaps to a sidewalk, 5 m in front of its middle; any number of such places), reach: 2 (how near it has to be to snap, in metres), wear: true (gets the Weathering slider), scatter: 3 (can be painted on in handfuls, 3 m apart),
// shutter: a roller shutter that goes up by day and down at night: { build() (its curtain, when it's down), up, top } (see shutters.js)
// solid: [[x0, x1, z0, z1, top, ...]] (boxes to stand on, or that are in the way: see solid.js), with solid.doors and solid.ladders if it has any.
// build must give a new geometry each time. seed (1 to 99999) is what the ‹ › buttons change: use it to vary the model.
import { PIECES, STOCK } from './walkup.js';
import * as THREE from './vendor/three.module.js';
import { brownstoneGeometry, brownstoneSolid, yardWallGeometry, yardWallSolid, WIDTH } from './brownstone.js';
import { townhouseGeometry, townhouseSolid } from './townhouse.js';
import { clapboardGeometry, clapboardSolid } from './clapboard.js';
import { walkupGeometry, walkupSolid, WALKUP_WIDTH } from './walkup.js';
import { shopflatsGeometry, shopflatsSolid, SHOPFLATS_WIDTH } from './shopflats.js';
import { loftGeometry, loftSolid, LOFT_WIDTH } from './lofts.js';
import { cornerflatsGeometry, cornerflatsSolid } from './cornerflats.js';
import { rowhouseGeometry, rowhouseSolid } from './rowhouse.js';
import { tenementGeometry, tenementSolid, TENEMENT_WIDTH } from './tenement.js';
import { redcornerGeometry, redcornerSolid, REDCORNER_WIDTH } from './redcorner.js';
import { pharmacyGeometry, pharmacySolid, PHARMACY_WIDTH } from './pharmacy.js';
import { greentrimGeometry, greentrimSolid, GREENTRIM_WIDTH } from './greentrim.js';
import { reddoorGeometry, reddoorSolid, REDDOOR_WIDTH } from './reddoor.js';
import { creamcornerGeometry, creamcornerSolid } from './creamcorner.js';
import { pinkcornerGeometry, pinkcornerSolid } from './pinkcorner.js';
import { roundcornerGeometry, roundcornerSolid } from './roundcorner.js';
import { grandflatsGeometry, grandflatsSolid, GRANDFLATS_WIDTH } from './grandflats.js';
import { tanloftGeometry, tanloftSolid, TANLOFT_WIDTH } from './tanloft.js';
import { balconyflatsGeometry, balconyflatsSolid, BALCONYFLATS_WIDTH } from './balconyflats.js';
import { orangeflatsGeometry, orangeflatsSolid, redflatsGeometry, redflatsSolid, ARCHFLATS_WIDTH } from './archflats.js';
import { rosewalkupGeometry, rosewalkupSolid, ROSEWALKUP_WIDTH } from './rosewalkup.js';
import { maroonflatsGeometry, maroonflatsSolid, MAROONFLATS_WIDTH } from './maroonflats.js';
import { archdoorGeometry, archdoorSolid, ARCHDOOR_WIDTH } from './archdoor.js';
import { redwalkupGeometry, redwalkupSolid, REDWALKUP_WIDTH } from './redwalkup.js';
import { firehouseGeometry, firehouseSolid, FIREHOUSE_WIDTH } from './firehouse.js';
import { blackcapGeometry, blackcapSolid, BLACKCAP_WIDTH } from './blackcap.js';
import { ovalcornerGeometry, ovalcornerSolid } from './ovalcorner.js';
import { stripecornerGeometry, stripecornerSolid } from './stripecorner.js';
import { navyloftGeometry, navyloftSolid, littleredGeometry, littleredSolid, stripedshopGeometry, stripedshopSolid, NAVYLOFT_WIDTH, LITTLERED_WIDTH, STRIPEDSHOP_WIDTH } from './cranberrypair.js';
import { redloftsGeometry, redloftsSolid, grayflatsGeometry, grayflatsSolid, greencrownGeometry, greencrownSolid, plainbrickGeometry, plainbrickSolid, PLAINBRICK_WIDTH, REDLOFTS_WIDTH, GRAYFLATS_WIDTH, GREENCROWN_WIDTH } from './cranberryrow.js';
import { shutterOf, whiteflatsGeometry, whiteflatsSolid, brickflatsGeometry, brickflatsSolid, WHITEFLATS_WIDTH, BRICKFLATS_WIDTH } from './shutterflats.js';
import { garageGeometry, garageSolid } from './garage.js';
import { subwayLotGeometry, subwayLotSolid, subwayLotOppositeSolid, bendGeometry, bendSolid, cornerGeometry, cornerSolid, cornerNarrowSolid, sidewalkNarrowSolid, sidewalkGeometry, lampGeometry, sidewalkSolid, sidewalkCutSolid, sidewalkEndGeometry, sidewalkEndSolid, sidewalkShortGeometry, sidewalkShortSolid, lampSolid, signGeometry, manholeGeometry, manholeSolid } from './street.js';
import { subwayGeometry, subwaySolid, subwayPavedSolid, subwayTunnelGeometry, subwayTunnelSolid, subwayTunnelEndSolid } from './subway.js';
import { alleyWallGeometry, alleyWallSolid, alleyFenceGeometry, alleyFenceSolid, tallFenceSolid } from './alley.js';

// A model the other way round, left for right: for the far side of a street, where its doors then face the ones across from them.
function mirrored(build) {
  return (options) => {
    const g = build(options);
    for (const { array: a, itemSize: n } of [g.attributes.position, g.attributes.color, g.attributes.glow])
      for (let i = 0; i < a.length; i += n * 3) for (let k = 0; k < n; k++) { const was = a[i + n + k]; a[i + n + k] = a[i + n * 2 + k]; a[i + n * 2 + k] = was; }   // (each triangle turned round, to face outwards still)
    const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i] = -p[i];
    const turned = g.attributes.normal.array; for (let i = 0; i < turned.length; i += 9) for (let k = i; k < i + 9; k += 3) turned[k] = -turned[k];   // (flat triangles: all three corners face the same way)
    g.computeBoundingSphere();
    return g;
  };
}
const mirroredSolid = (list) => list.map(([x0, x1, z0, z1, top, bottom, end, f]) => [-x1, -x0, z0, z1, top, bottom, end, f && { x: -f.x, z: f.z, turn: -f.turn }]);

export const MODELS = {
  brownstone: { name: 'Brownstone', category: 'Buildings', search: 'house row townhouse stoop new york fence gate', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: brownstoneSolid, build: brownstoneGeometry },
  brownstoneMirrored: { name: 'Brownstone, mirrored', category: 'Buildings', search: 'house row townhouse stoop new york fence gate opposite flipped', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: mirroredSolid(brownstoneSolid), build: mirrored((o) => brownstoneGeometry({ ...o, side: 1 })) },
  roundBrownstone: { name: 'Brown brick brownstone', category: 'Buildings', search: 'house row townhouse stoop new york fence gate round bay bow iron', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: brownstoneSolid, build: (o) => brownstoneGeometry({ ...o, look: 'brown' }) },
  roundBrownstoneMirrored: { name: 'Brown brick brownstone, mirrored', category: 'Buildings', search: 'house row townhouse stoop new york fence gate round bay bow iron opposite flipped', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: mirroredSolid(brownstoneSolid), build: mirrored((o) => brownstoneGeometry({ ...o, look: 'brown' })) },
  yellowBrownstone: { name: 'Yellow brick brownstone', category: 'Buildings', search: 'house row townhouse stoop new york fence gate round bay bow', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: brownstoneSolid, build: (o) => brownstoneGeometry({ ...o, look: 'yellow' }) },
  yellowBrownstoneMirrored: { name: 'Yellow brick brownstone, mirrored', category: 'Buildings', search: 'house row townhouse stoop new york fence gate round bay bow opposite flipped', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: mirroredSolid(brownstoneSolid), build: mirrored((o) => brownstoneGeometry({ ...o, look: 'yellow', side: 1 })) },
  townhouse: { name: 'Townhouse', category: 'Buildings', search: 'house row brick flat stoop iron railing new york greek', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: townhouseSolid, build: townhouseGeometry },
  townhouseMirrored: { name: 'Townhouse, mirrored', category: 'Buildings', search: 'house row brick flat stoop iron railing new york greek opposite flipped', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: mirroredSolid(townhouseSolid), build: mirrored(townhouseGeometry) },
  rowhouse: { name: 'Little red house', category: 'Buildings', search: 'house row narrow small two storey painted brick gap', rooted: true, join: { townhouse: [[5.7, 0], [-5.7, 0]], yellowBrownstone: [[5.7, 0], [-5.7, 0]] }, solid: rowhouseSolid, build: rowhouseGeometry },
  clapboard: { name: 'Clapboard house', category: 'Buildings', search: 'house row blue wood siding shabby old stoop fence', rooted: true, row: WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: clapboardSolid, build: clapboardGeometry },
  walkup: { name: 'Corner walkup', category: 'Buildings', search: 'apartment tenement bodega deli shop fire escape home brick', rooted: true, join: { brownstone: [[(WIDTH + WALKUP_WIDTH) / 2, 0]] }, solid: walkupSolid, build: walkupGeometry },
  tenement: { name: 'Corner tenement', category: 'Buildings', search: 'apartment corner shop store awning fire escape brick sandstone arched', rooted: true, join: { brownstoneMirrored: [[-(WIDTH + TENEMENT_WIDTH) / 2, 0]] }, solid: tenementSolid, build: tenementGeometry },
  pharmacy: { name: 'Pharmacy corner building', category: 'Buildings', search: 'apartment corner shop store drugstore chemist brick slate blue cornice quoins', rooted: true, join: { yellowBrownstoneMirrored: [[(WIDTH + PHARMACY_WIDTH) / 2, 0]] }, solid: pharmacySolid, build: pharmacyGeometry },
  redcorner: { name: 'Red corner building', category: 'Buildings', search: 'apartment corner shop store white awning fire escape brick black cornice', rooted: true, join: { brownstoneMirrored: [[-(WIDTH + REDCORNER_WIDTH) / 2, 0]], roundBrownstoneMirrored: [[-(WIDTH + REDCORNER_WIDTH) / 2, 0]] }, solid: redcornerSolid, build: redcornerGeometry },
  greentrim: { name: 'White building, green trim', category: 'Buildings', search: 'apartment row flats cream white brick green cornice stone base', rooted: true, row: GREENTRIM_WIDTH, solid: greentrimSolid, build: greentrimGeometry },
  reddoor: { name: 'Brick house, red door', category: 'Buildings', search: 'apartment row flats brown brick black windows bars pediment', rooted: true, row: REDDOOR_WIDTH, solid: reddoorSolid, build: reddoorGeometry },
  creamcorner: { name: 'Cream corner building', category: 'Buildings', search: 'apartment corner shop store grocery red black awning fire escape white brick brown cornice shutters', rooted: true, solid: creamcornerSolid, build: creamcornerGeometry },
  pinkcorner: { name: 'Pink corner building', category: 'Buildings', search: 'apartment corner shop store gallery black fire escape pink brick cream stone red cornice', rooted: true, solid: pinkcornerSolid, build: pinkcornerGeometry },
  roundcorner: { name: 'Round corner building', category: 'Buildings', search: 'apartment corner shop store round tower turret gray brown brick green cornice black awning fire escape', rooted: true, solid: roundcornerSolid, build: roundcornerGeometry },
  grandflats: { name: 'Grand red flats', category: 'Buildings', search: 'apartment row shop store green awning fire escape red brick carved stone black cornice', rooted: true, row: GRANDFLATS_WIDTH, solid: grandflatsSolid, build: grandflatsGeometry },
  orangeflats: { name: 'Arched flats, orange', category: 'Buildings', search: 'apartment row brick arched window hoods green fire escape brownstone', rooted: true, row: ARCHFLATS_WIDTH, solid: orangeflatsSolid, build: orangeflatsGeometry },
  redflats: { name: 'Arched flats, red, with shops', category: 'Buildings', search: 'apartment row shops store painted brick arched window hoods', rooted: true, row: ARCHFLATS_WIDTH, solid: redflatsSolid, build: redflatsGeometry },
  balconyflats: { name: 'Balcony flats', category: 'Buildings', search: 'apartment row shops store red brick black balcony awning fire escape cornice wide', rooted: true, row: BALCONYFLATS_WIDTH, solid: balconyflatsSolid, build: balconyflatsGeometry },
  tanloft: { name: 'Tan loft building', category: 'Buildings', search: 'apartment row shop store workshop tan brown brick black iron storefront arched', rooted: true, row: TANLOFT_WIDTH, solid: tanloftSolid, build: tanloftGeometry },
  rosewalkup: { name: 'Rose walk-up', category: 'Buildings', search: 'apartment row narrow brown red brick tan painted ground floor black fire escape cornice tile bands', rooted: true, row: ROSEWALKUP_WIDTH, solid: rosewalkupSolid, build: rosewalkupGeometry },
  maroonflats: { name: 'Maroon-bottomed flats', category: 'Buildings', search: 'apartment row plain red brick gray arched windows black cornice fire escape awning door', rooted: true, row: MAROONFLATS_WIDTH, solid: maroonflatsSolid, build: maroonflatsGeometry },
  archdoor: { name: 'Arched-door flats', category: 'Buildings', search: 'apartment row tan yellow brick brown stone red painted ground floor green door arch pillars fire escape', rooted: true, row: ARCHDOOR_WIDTH, solid: archdoorSolid, build: archdoorGeometry },
  redwalkup: { name: 'Red walk-up', category: 'Buildings', search: 'apartment row narrow bright red brick slate blue pillars double doors gable black fire escape cornice', rooted: true, row: REDWALKUP_WIDTH, solid: redwalkupSolid, build: redwalkupGeometry },
  firehouse: { name: 'Old firehouse', category: 'Buildings', search: 'apartment row shop store engine red painted brick green cornice attic dormers awning', rooted: true, row: FIREHOUSE_WIDTH, solid: firehouseSolid, build: firehouseGeometry },
  blackcap: { name: 'Black-capped flats', category: 'Buildings', search: 'apartment row shop store red brick black window caps metal sign', rooted: true, row: BLACKCAP_WIDTH, solid: blackcapSolid, build: blackcapGeometry },
  ovalcorner: { name: 'Oval-window corner building', category: 'Buildings', search: 'apartment shop store cream plaster white stone round tower corner brown cornice gray orange fire escape', rooted: true, solid: ovalcornerSolid, build: ovalcornerGeometry },
  stripecorner: { name: 'Striped corner building', category: 'Buildings', search: 'apartment corner shop store red brick cream stone stripes cornice two shops red fire escape awning', rooted: true, solid: stripecornerSolid, build: stripecornerGeometry },
  navyloft: { name: 'Navy shop loft', category: 'Buildings', search: 'apartment row store yellow brick navy blue gold rosettes green cornice wide windows gray fire escape', rooted: true, row: NAVYLOFT_WIDTH, solid: navyloftSolid, build: navyloftGeometry },
  littlered: { name: 'Little red shop', category: 'Buildings', search: 'row store small low two storey red brick white front orange panels cream gable', rooted: true, row: LITTLERED_WIDTH, solid: littleredSolid, build: littleredGeometry },
  stripedshop: { name: 'Striped awning shop', category: 'Buildings', search: 'row store small low two storey dark red brick black cornice black white striped awning glass front', rooted: true, row: STRIPEDSHOP_WIDTH, solid: stripedshopSolid, build: stripedshopGeometry },
  redlofts: { name: 'Wide red lofts', category: 'Buildings', search: 'apartment row store two shops wide red brick pale windows arches black cornice blue awning two fire escapes', rooted: true, row: REDLOFTS_WIDTH, solid: redloftsSolid, build: redloftsGeometry },
  grayflats: { name: 'Curved balcony flats', category: 'Buildings', search: 'apartment row store gray stone white curved round balconies ladders fire escape black front gold awning', rooted: true, row: GRAYFLATS_WIDTH, solid: grayflatsSolid, build: grayflatsGeometry },
  greencrown: { name: 'Green cornice corner', category: 'Buildings', search: 'apartment corner row store brown tan stone green cornice pediments brick black sign', rooted: true, row: GREENCROWN_WIDTH, solid: greencrownSolid, build: greencrownGeometry },
  plainbrick: { name: 'Plain brick with two shops', category: 'Buildings', search: 'apartment row store two shops three storey wide dark red brick flat roof blue front red door black silver front', rooted: true, row: PLAINBRICK_WIDTH, solid: plainbrickSolid, build: plainbrickGeometry },
  whiteflats: { name: 'Shutter flats, white', category: 'Buildings', search: 'apartment row shop store white plaster red cornice sign green fire escape roller shutter', rooted: true, row: WHITEFLATS_WIDTH, join: { brickflats: [[-(WHITEFLATS_WIDTH + BRICKFLATS_WIDTH) / 2, 0]] }, solid: whiteflatsSolid, build: whiteflatsGeometry, shutter: shutterOf('white') },
  brickflats: { name: 'Shutter flats, brick', category: 'Buildings', search: 'apartment row shop store red brick yellow cornice sign awning green fire escape roller shutter graffiti', rooted: true, row: BRICKFLATS_WIDTH, join: { whiteflats: [[(WHITEFLATS_WIDTH + BRICKFLATS_WIDTH) / 2, 0]] }, solid: brickflatsSolid, build: brickflatsGeometry, shutter: shutterOf('brick') },
  garage: { name: 'Red garage', category: 'Buildings', search: 'warehouse shop no parking arched door painted brick low wide graffiti', rooted: true, solid: garageSolid, build: garageGeometry },
  shopflats: { name: 'Flats over shops', category: 'Buildings', search: 'apartment row shop store storefront awning fire escape brick cornice tenement', rooted: true, row: SHOPFLATS_WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: shopflatsSolid, build: shopflatsGeometry },
  loft: { name: 'Loft building', category: 'Buildings', search: 'apartment warehouse row shop store storefront fire escape brick white painted arched cornice', rooted: true, row: LOFT_WIDTH, join: { sidewalk: [[0, -8.55]] }, solid: loftSolid, build: loftGeometry },
  cornerflats: { name: 'Corner flats with deli', category: 'Buildings', search: 'apartment corner tower shop store deli awning fire escape brick green cornice', rooted: true, join: { sidewalk: [[0, -8.55]], loft: [[9.475, 0]] }, solid: cornerflatsSolid, build: cornerflatsGeometry },
  sidewalk: { name: 'Sidewalk', category: 'Street', search: 'pavement curb kerb drain slate path', rooted: true, wear: true, row: WIDTH, join: { brownstone: [[0, 8.55]], brownstoneMirrored: [[0, 8.55]], townhouse: [[0, 8.55]], yellowBrownstone: [[0, 8.55]], yellowBrownstoneMirrored: [[0, 8.55]], roundBrownstone: [[0, 8.55]], roundBrownstoneMirrored: [[0, 8.55]] }, solid: sidewalkSolid, build: sidewalkGeometry },
  sidewalkCut: { name: 'Sidewalk with curb cut', category: 'Street', search: 'pavement kerb ramp slope end', rooted: true, join: { sidewalk: [[-WIDTH, 0]] }, solid: sidewalkCutSolid, build: (o) => sidewalkGeometry({ ...o, cut: true }) },
  sidewalkCutMirrored: { name: 'Sidewalk with curb cut, mirrored', category: 'Street', search: 'pavement kerb ramp slope end opposite flipped', rooted: true, join: { sidewalk: [[WIDTH, 0]] }, solid: mirroredSolid(sidewalkCutSolid), build: mirrored((o) => sidewalkGeometry({ ...o, cut: true })) },
  sidewalkNarrow: { name: 'Sidewalk, narrow', category: 'Street', search: 'pavement curb kerb drain slate path empty block', rooted: true, wear: true, row: WIDTH, join: { sidewalk: [[WIDTH, 0], [-WIDTH, 0]] }, solid: sidewalkNarrowSolid, build: (o) => sidewalkGeometry({ ...o, narrow: true }) },
  sidewalkCornerNarrow: { name: 'Sidewalk corner, narrow', category: 'Street', search: 'pavement curb kerb slate path empty block', rooted: true, join: { sidewalkNarrow: [[6.5, 0]] }, solid: cornerNarrowSolid, build: (o) => cornerGeometry({ ...o, narrow: true }) },
  sidewalkCornerNarrowMirrored: { name: 'Sidewalk corner, narrow, mirrored', category: 'Street', search: 'pavement curb kerb slate path empty block opposite flipped', rooted: true, join: { sidewalkNarrow: [[-6.5, 0]] }, solid: mirroredSolid(cornerNarrowSolid), build: mirrored((o) => cornerGeometry({ ...o, narrow: true })) },
  subway: { name: 'Subway station, uptown', category: 'Street', search: 'metro underground entrance platform train track stairs green railing globe', rooted: true, same: true, solid: subwaySolid, build: () => subwayGeometry({ open: true, bound: 'UPTOWN' }) },
  subwayTunnel: { name: 'Subway tunnel', category: 'Street', search: 'metro underground train track', rooted: true, same: true, row: 14, solid: subwayTunnelSolid, build: () => subwayTunnelGeometry() },
  subwayTunnelEnd: { name: 'Subway tunnel, end', category: 'Street', search: 'metro underground train track', rooted: true, same: true, join: { subwayTunnel: [[-14, 0]] }, solid: subwayTunnelEndSolid, build: () => subwayTunnelGeometry({ end: true }) },
  subwayPaved: { name: 'Subway station, downtown', category: 'Street', search: 'metro underground entrance platform train track stairs green railing globe', rooted: true, same: true, solid: subwayPavedSolid, build: () => subwayGeometry({ bound: 'DOWNTOWN' }) },
  subwayLot: { name: 'Paving beside the subway', category: 'Street', search: 'pavement sidewalk slate lot plaza station', rooted: true, solid: subwayLotSolid, build: subwayLotGeometry },
  subwayLotOpposite: { name: 'Paving beside the subway, other side', category: 'Street', search: 'pavement sidewalk slate lot plaza station opposite flipped', rooted: true, solid: subwayLotOppositeSolid, build: (o) => subwayLotGeometry({ ...o, opposite: true }) },
  sidewalkEnd: { name: 'Sidewalk end', category: 'Street', search: 'pavement curb kerb slate path dead end wall gap', rooted: true, join: { sidewalk: [[-4.725, 0], [4.725, 0]] }, solid: sidewalkEndSolid, build: sidewalkEndGeometry },
  sidewalkShort: { name: 'Short sidewalk', category: 'Street', search: 'pavement curb kerb slate path dead end', rooted: true, join: { sidewalk: [[-5.175, 0], [5.175, 0]] }, solid: sidewalkShortSolid, build: sidewalkShortGeometry },
  sidewalkCorner: { name: 'Sidewalk corner', category: 'Street', search: 'pavement curb kerb slate path', rooted: true, join: { sidewalk: [[6.5, 0]] }, solid: cornerSolid, build: cornerGeometry },
  sidewalkCornerMirrored: { name: 'Sidewalk corner, mirrored', category: 'Street', search: 'pavement curb kerb slate path opposite flipped', rooted: true, join: { sidewalk: [[-6.5, 0]] }, solid: mirroredSolid(cornerSolid), build: mirrored(cornerGeometry) },
  sidewalkBend: { name: 'Sidewalk round a bend', category: 'Street', search: 'pavement curb kerb slate path corner turn outside', rooted: true, solid: bendSolid, build: bendGeometry },
  alleyWall: { name: 'Brick wall', category: 'Street', search: 'fence alley garden', rooted: true, row: WIDTH, solid: alleyWallSolid, build: alleyWallGeometry },
  alleyFence: { name: 'Wooden fence', category: 'Street', search: 'slats boards planks alley yard', rooted: true, solid: alleyFenceSolid, build: alleyFenceGeometry },
  alleyFenceTall: { name: 'Wooden fence, tall', category: 'Street', search: 'slats boards planks alley yard gap high', rooted: true, solid: tallFenceSolid, build: (o) => alleyFenceGeometry({ ...o, tall: true }) },
  yardWall: { name: 'Short brick wall', category: 'Street', search: 'low garden yard brownstone fence brown', rooted: true, solid: yardWallSolid, build: yardWallGeometry },
  manhole: { name: 'Manhole cover', category: 'Street', search: 'sewer drain lid iron hole road', rooted: true, solid: manholeSolid, build: manholeGeometry },
  lamp: { name: 'Street lamp', category: 'Street', search: 'light lamppost lantern', rooted: true, same: true, join: { sidewalk: [[-3.5, 2.8], [3.5, 2.8]] }, reach: 1.8, solid: lampSolid, build: lampGeometry },
  // (these two streets, and the one with signWool, have been renamed: the signs' own keys stay as they were, so that maps saved before still have them)
  signAcorn: { name: 'Street signs, Cranberry Street and Carp Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'CRANBERRY ST', across: 'CARP ST' }, build() { return signGeometry(this.names); } },
  signMaple: { name: 'Street signs, Vinegar Street and Carp Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'VINEGAR ST', across: 'CARP ST' }, build() { return signGeometry(this.names); } },
  signWool: { name: 'Street signs, Mustard Street and Carp Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'CARP ST', across: 'MUSTARD ST' }, build() { return signGeometry(this.names); } },   // (the other way round: it hangs on a corner turned by a quarter)
  signCrumb: { name: 'Street signs, Crumb Street and Carp Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'CARP ST', across: 'CRUMB ST' }, build() { return signGeometry(this.names); } },   // (for the inside of the bend)
  signCranberryPike: { name: 'Street signs, Cranberry Street and Pike Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'CRANBERRY ST', across: 'PIKE ST' }, build() { return signGeometry(this.names); } },
  signVinegarPike: { name: 'Street signs, Vinegar Street and Pike Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'VINEGAR ST', across: 'PIKE ST' }, build() { return signGeometry(this.names); } },
  signMustardPike: { name: 'Street signs, Mustard Street and Pike Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'PIKE ST', across: 'MUSTARD ST' }, build() { return signGeometry(this.names); } },
  signCrumbPike: { name: 'Street signs, Crumb Street and Pike Street', category: 'Street', search: 'name corner lamppost', rooted: true, same: true, solid: [], names: { along: 'CRUMB ST', across: 'PIKE ST' }, build() { return signGeometry(this.names); } },
};

// category -> its models' keys, as the World Builder lists them
export const catalog = {};
for (const [key, m] of Object.entries(MODELS)) catalog[m.category] = (catalog[m.category] ? catalog[m.category] + ' ' : '') + key;

export const objMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, shadowSide: THREE.FrontSide });   // (FrontSide: or a model's outline would shade the whole of it)

// Things that light up at dusk. A model's optional `glow` attribute says which of its corners do: 0 doesn't, otherwise a kind plus a
// number from 0 to 1 that is the window's own, which settles whether it is lit:
//   1 glass, 2 the shine on it (by that number, both are lit or both dark, and never change), 3 a lit room's walls and furniture, 4 an indoor lamp, always on; 5 a street lamp, the only one that flickers
//   (3.61 to 3.9 and 4.61 to 4.9: the same as 3 and 4, on furniture. The last two digits are the number of the piece, and its outlines are that below 0)
export const clock = { value: 0 };   // seconds
export const gone = { value: new Float32Array(32) };   // how far each piece of furniture has faded, 0 to 1, to see him past it
// Seeing into a home from outside its walls. lo, hi: the corners of its two rooms, in the world. on: how far whatever is between the camera and each is cut away, 0 to 1.
// alone: how far everything outside the room he's in is hidden behind `dark`
export const peek = { lo: { value: [new THREE.Vector3(), new THREE.Vector3()] }, hi: { value: [new THREE.Vector3(), new THREE.Vector3()] }, on: { value: new Float32Array(2) }, alone: { value: 0 },
  // joined: 1 if the two rooms are one, open to each other. corner: the wall across its corner, if it has one: which way that faces, x and z, and how far that way it is
  joined: { value: 0 }, corner: { value: new THREE.Vector3(0, 0, 1e6) },
  // in a house with its stairs in it: how far everything over the top of the first room is hidden, all but the stairs, and the corners of the space round them
  above: { value: 0 }, wellLo: { value: new THREE.Vector3() }, wellHi: { value: new THREE.Vector3() },
  // walls: near the stairs, with the camera up there, the upper floor's far walls still stand: how much, 0 to 1. top: how high they go
  walls: { value: 0 }, top: { value: 0 },
  slab: { value: new THREE.Vector3() } };   // the floor between the two: from how high to how high, and how much of it there is, 0 to 1
const INTO = `uniform vec3 peekLo[2], peekHi[2]; uniform float peekOn[2], peekAbove, peekWalls, peekTop; uniform vec3 peekWellLo, peekWellHi, peekSlab, peekCorner; uniform float peekJoined;
    float peekInto(vec3 ray, vec3 lo, vec3 hi, float in_) {   // how many times ray it is from the camera into a room, or -1 if that way misses it
      ray += vec3(lessThan(abs(ray), vec3(1e-4))) * 2e-4;   // (never divided by nothing)
      vec3 a = (lo - cameraPosition) / ray, b = (hi - cameraPosition) / ray, first = min(a, b), last = max(a, b);
      float into = max(max(first.x, first.y), first.z), end = min(min(last.x, last.y), last.z);
      float to = dot(peekCorner.xy, ray.xz), left = peekCorner.z - in_ - dot(peekCorner.xy, cameraPosition.xz);   // (in_: how far inside that corner wall)
      if (abs(to) < 1e-5) { if (left < 0.) return -1.; } else if (to < 0.) into = max(into, left / to); else end = min(end, left / to);
      return end < max(into, 0.) ? -1. : max(into, 0.);
    }
    float peekInto(vec3 ray, vec3 lo, vec3 hi) { return peekInto(ray, lo, hi, 0.); }
    float peekUpper(vec3 ray) { return peekInto(ray, vec3(peekLo[0].x, min(peekHi[0].y, peekTop - .01), peekLo[0].z), vec3(peekHi[0].x, peekTop, peekHi[0].z)); }   // into the upper floor
    bool peekUp(vec3 ray) {   // whether that way goes up out of the first room, through the opening over the stairs (anywhere else its ceiling is in the way)
      float t = (peekHi[0].y - cameraPosition.y) / max(ray.y, 1e-5); vec2 p = cameraPosition.xz + ray.xz * t;
      return ray.y > 0. && t > 0. && t < 1. && all(greaterThan(p, peekLo[0].xz)) && all(lessThan(p, peekHi[0].xz));
    }`;
const peekUniforms = { peekLo: peek.lo, peekHi: peek.hi, peekOn: peek.on, peekAlone: peek.alone, peekAbove: peek.above, peekWellLo: peek.wellLo, peekWellHi: peek.wellHi, peekSlab: peek.slab, peekWalls: peek.walls, peekTop: peek.top, peekJoined: peek.joined, peekCorner: peek.corner };
const DARK = 'vec3(.03, .015, .06)';
export const dark = new THREE.Mesh(new THREE.SphereGeometry(100, 16, 12), new THREE.ShaderMaterial({ uniforms: peekUniforms, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec3 vPlace; void main() { vPlace = position + cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.); }',
  fragmentShader: `varying vec3 vPlace; uniform float peekAlone; ${INTO}
    void main() { float seen = 0.; for (int i = 0; i < 2; i++) if (peekInto(vPlace - cameraPosition, peekLo[i] + vec3(.01, .024, .01), peekHi[i] - vec3(.01, .045, .01)) >= 0.) seen += peekOn[i]; if (peekAbove > .01 && peekInto(vPlace - cameraPosition, peekWellLo, peekWellHi) >= 0.) seen += peekAbove; if (peekWalls > .01 && peekUpper(vPlace - cameraPosition) >= 0.) seen += peekWalls; gl_FragColor = vec4(${DARK}, peekAlone * (1. - min(1., seen))); }` }));
dark.renderOrder = 9; dark.frustumCulled = false; dark.visible = false;
const PIECE = { stairs: PIECES.crate, rail: PIECES.rail };
// the darkness behind the stairs, where they come up out of the room: the far sides of the space round them
export const darkWell = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ uniforms: peekUniforms, side: THREE.BackSide, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vPlace; uniform vec3 peekWellLo, peekWellHi; void main() { vPlace = mix(peekWellLo, peekWellHi, position + .5); gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.); }',
  fragmentShader: `varying vec3 vPlace; uniform float peekAlone; ${INTO}
    void main() { vec3 ray = vPlace - cameraPosition; if (peekUp(ray) || peekInto(ray, peekLo[0], peekHi[0]) > max(0., peekInto(ray, peekWellLo, peekWellHi))) discard; gl_FragColor = vec4(${DARK}, peekAbove * (1. - peekWalls)); }` }));   // (not where the room is seen through it)
darkWell.renderOrder = 8; darkWell.frustumCulled = false; darkWell.visible = false;
objMat.onBeforeCompile = (s) => {
  s.uniforms.clock = clock; s.uniforms.gone = gone; Object.assign(s.uniforms, peekUniforms);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute float glow; uniform float clock, gone[32]; varying vec4 vLit; varying float vRoom, vGone, vProp, vWhole, vStair; varying vec3 vPlace;
    float dice(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vPlace = (modelMatrix * vec4(transformed, 1.)).xyz; vLit = vec4(0.); vRoom = glow > 2.99 && glow < 4. ? 1. : 0.;
    int piece = int(floor((fract(glow) - .6) * 100. + .5)); if (glow < 0.) piece = int(floor(glow * -100. + .5)); vGone = (glow < 0. || glow > 3.605 && glow < 4.95) && piece > 0 && piece < 31 ? gone[piece] : 0.; vProp = glow < 0. && piece == 31 ? 1. : 0.; vWhole = (glow < 0. || glow > 3.605 && glow < 4.95) && (piece == 5 || piece == 6 || piece == ${STOCK.left} || piece == ${STOCK.chest} || piece == ${STOCK.coolers}) ? 1. : 0.;   // (the kitchen, and what stands along the bodega's walls, keeps its back when the wall behind it is cut away: see PIECES)
    vStair = (glow < 0. || glow > 3.605 && glow < 4.95) && (piece == ${PIECE.stairs} || piece == ${PIECE.rail}) ? 1. : 0.;
    if (glow > .5 && vRoom < .5) {
      float kind = floor(glow), id = floor(fract(glow) * 4096. + .5) / 4096., me = dice(id, floor(modelMatrix[3].x * 2.) + floor(modelMatrix[3].z * 2.) * .37);
      float on = step(dice(me, 0.), .5);   // about half the windows are lit, and each stays as it is for good
      vec3 lamp = vec3(1., .52, .1);   // every lit window is the same warm yellow
      if (kind > 3.5) on = 1.;
      if (kind > 4.5) lamp = vec3(1., .19, .01);
      if (kind > 4.5) lamp *= .94 + .06 * sin(clock * 7. + me * 40.) * sin(clock * 2.3 + me * 9.);
      if (kind > 1.5 && kind < 2.5) lamp *= 1.25;
      vLit = vec4(lamp, on);
    }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vLit; varying float vRoom, vGone, vProp, vWhole, vStair; varying vec3 vPlace; ${INTO}`)
    // fades out as a finer and finer grid of dots
    .replace('#include <color_fragment>', `#include <color_fragment>
    float faded = max(vGone, vProp * (1. - smoothstep(.45, 1.1, length(vViewPosition))));
    float hidden = 0.; bool stair = vStair > .5 && peekAbove > .01;   // (the stairs in a house always stay)
    for (int i = 0; i < 2; i++) if (peekOn[i] > .01 && !stair) {   // (the second time with what hangs on the near wall)
      // (what's in one half of a joined room is never in the way of the other half)
      if (peekJoined > .5 && all(greaterThan(vPlace, peekLo[1 - i] - .0004)) && all(lessThan(vPlace, peekHi[1 - i] + .0004))) {
        vec2 lo0 = peekLo[i].xz, lo1 = peekLo[1 - i].xz, hi0 = peekHi[i].xz, hi1 = peekHi[1 - i].xz, p = vPlace.xz, turn_ = max(lo0, lo1);   // turn_: the corner of the wall between the halves
        bvec2 low = lessThan(p, lo0 + .15), high = greaterThan(p, hi0 - .15);   // past a side of this half that the other hasn't got, or as good as
        if ((low.x && abs(lo0.x - lo1.x) > .01 || low.y && abs(lo0.y - lo1.y) > .01 || high.x && abs(hi0.x - hi1.x) > .01 || high.y && abs(hi0.y - hi1.y) > .01) && any(greaterThan(abs(p - turn_), vec2(.013)))) continue;
      }
      vec3 ray = vPlace - cameraPosition, in_ = vec3(.14, .035, .14); float back = 1. - .01 / length(ray);
      if (peekInto(ray, peekLo[i], peekHi[i]) > back || vWhole < .5 && peekInto(ray, peekLo[i] + in_, peekHi[i] - in_ - vec3(0., .01, 0.), .14) > back) faded = max(faded, peekOn[i]);
      // and the foot of that wall, seen under the edge of the room
      vec3 lo = peekLo[i], hi = peekHi[i], under = step(cameraPosition, lo) * step(vPlace, lo + .15), over = step(hi, cameraPosition) * step(hi - .15, vPlace), away = max(lo - vPlace, vPlace - hi), up = abs(normalize(cross(dFdx(vPlace), dFdy(vPlace))));
      if (vWhole < .5 && (max(under.x, over.x) > .5 && away.x < .4 && away.z < -.03 || max(under.z, over.z) > .5 && away.z < .4 && away.x < -.03) && vPlace.y > lo.y + (up.y < .5 ? .01 : .036) && vPlace.y < hi.y - .05) faded = max(faded, peekOn[i]);
    }
    bool up = peekAbove > .01 && peekUp(vPlace - cameraPosition);   // (upstairs always shows through the opening over the stairs, seen from below)
    // which of the upper floor's walls this is part of, if any, seen from inside: not the near ones, that the camera looks in over
    vec3 wall0 = peekLo[0], wall1 = peekHi[0], eye = cameraPosition;
    float lip = vPlace.y > peekSlab.x && vPlace.y < peekSlab.y - .03 ? -.003 : .07;   // how far it may stick out: skirting boards and rails do, but level with the floor that would be the floor's own cut edge
    bool farWall = peekAbove > .01 && vPlace.y < peekTop && (vPlace.x > wall0.x - .35 && vPlace.x < wall0.x + lip && eye.x > wall0.x || vPlace.x > wall1.x - lip && vPlace.x < wall1.x + .35 && eye.x < wall1.x || vPlace.z > wall0.z - .35 && vPlace.z < wall0.z + lip && eye.z > wall0.z || vPlace.z > wall1.z - lip && vPlace.z < wall1.z + .35 && eye.z < wall1.z);
    if (peekWalls > .01 && !stair && !up) {
      vec2 q = mod(floor(gl_FragCoord.xy), 4.), h = floor(q / 2.), l = mod(q, 2.); vec3 ray = vPlace - eye;
      if (peekWalls > (4. * mod(2. * l.x + 3. * l.y, 4.) + mod(2. * h.x + 3. * h.y, 4.) + .5) / 16.) {
        if (vPlace.y > wall1.y && all(greaterThan(vPlace.xz, wall0.xz - 1.6)) && all(lessThan(vPlace.xz, wall1.xz + 1.6))) { if (vPlace.y >= peekTop - .02) { if (peekUpper(ray) > 1. + .01 / length(ray)) discard; hidden = 1.; } else if (!farWall) discard; up = true; }
        else if ((any(lessThan(vPlace.xz, wall0.xz)) || any(greaterThan(vPlace.xz, wall1.xz))) && peekUpper(ray) > 1. - .01 / length(ray)) discard;
      }
    }
    // whatever stands outside in front of the space round the stairs
    if (peekAbove > .01 && !stair && !up && (any(lessThan(vPlace.xz, peekLo[0].xz)) || any(greaterThan(vPlace.xz, peekHi[0].xz)))) { vec3 ray = vPlace - cameraPosition; if (peekInto(ray, peekWellLo, peekWellHi) > 1. - .01 / length(ray)) faded = max(faded, peekAbove); }
    // upstairs: gone where the stairs may be behind it (darkWell is behind those), and otherwise as dark as what's outside
    if (peekAbove > .01 && !stair && !up && vPlace.y > peekHi[0].y && all(greaterThan(vPlace.xz, peekLo[0].xz - 1.6)) && all(lessThan(vPlace.xz, peekHi[0].xz + 1.6))) {
      vec3 ray = vPlace - cameraPosition; if (peekInto(ray, peekWellLo, peekWellHi) >= 0.) faded = max(faded, peekAbove); else hidden = peekAbove;
    }
    if (peekAbove > .01 && !stair && !up && vPlace.y > peekSlab.x && vPlace.y < peekSlab.y && all(greaterThan(vPlace.xz, peekLo[0].xz - 1.6)) && all(lessThan(vPlace.xz, peekHi[0].xz + 1.6))) {
      float part = peekAbove * (1. - peekSlab.z); if (farWall) part = 0.; if (all(greaterThan(vPlace.xz, peekLo[0].xz + .01)) && all(lessThan(vPlace.xz, peekHi[0].xz - .01))) faded = max(faded, part); else hidden = max(hidden, part);   // (and the walls at that height)
    }
    if (faded > .01) { vec2 q = mod(floor(gl_FragCoord.xy), 4.), h = floor(q / 2.), l = mod(q, 2.); if (faded > (4. * mod(2. * l.x + 3. * l.y, 4.) + mod(2. * h.x + 3. * h.y, 4.) + .5) / 16.) discard; }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb *= 1. - vLit.a * .85; totalEmissiveRadiance += vLit.rgb * vLit.a + diffuseColor.rgb * vRoom * vec3(.5, .36, .27);')
    .replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, ${DARK}, hidden);`)
    // a pool of lamplight stays orange even on blue stone, which by itself would only turn it grey
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_SPOT_LIGHTS > 0
      float lampLit = 0.;
      for (int k = NUM_SPOT_LIGHT_SHADOWS; k < NUM_SPOT_LIGHTS; k++) {
        IncidentLight lamp; getSpotLightInfo(spotLights[k], geometryPosition, lamp);
        float facing = max(dot(normal, lamp.direction), 0.);
        reflectedLight.directDiffuse += lamp.color * facing * .06; lampLit += lamp.color.r * facing;
      }
      vec3 warm = mix(vec3(1.), vec3(1., .66, .26), min(1., lampLit * .22));
      reflectedLight.directDiffuse *= warm; reflectedLight.indirectDiffuse *= warm;
    #endif`);
};

// Coloured shapes joined into one: [{ geo, color, pos, rot, scale }], the last three optional.
export function combine(parts) {
  const at = [], col = [], v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (const { geo, color = 0xffffff, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
    m.compose(new THREE.Vector3(...pos), q.setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)); c.set(color);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); at.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3), 1));
  out.computeVertexNormals(); out.computeBoundingSphere();
  return out;
}
