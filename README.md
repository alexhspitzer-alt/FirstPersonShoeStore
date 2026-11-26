# First Person Shoe Store

A small rectangular store with touch-first looking and single-step movement.
There are no HUD, external assets, physics, or backend.

## Controls

- Drag anywhere to look with inverted axes: dragging right turns left, and dragging up looks down. Vertical looking stops short of flipping over.
- Double-tap the visible floor to take one 0.7 m step toward that spot (shorter if nearby).
- Looking fully down (80–85°) disables stepping and cancels a stride in progress;
  looking remains active. Look up and double-tap again to move.
- Single taps, long presses, drags, and taps on walls/ceiling do not move you.
- Steps ease over 0.18 seconds and stop short of walls. Double-taps during a step
  are ignored rather than queued; looking still works during movement.

The same gestures work with a mouse or pen. There are no keyboard controls,
joystick, pointer lock, or buttons. Sensitivity, gesture thresholds, step size,
and room clearance live in `src/config.ts`.

## Object classes

`src/objects/objectClasses.ts` defines reusable classes for future objects.
`createObjectDefinition(id, classId, overrides?)` makes an independent
description of one object; it does not add a mesh to the scene. Its caller
supplies a stable ID and is responsible for keeping IDs unique. Position and
rotation belong to game state, not these definitions. The current room still
uses the simple geometry in `world/createStore.ts`.

| Class | Examples | Changes from shared defaults |
| --- | --- | --- |
| `architecture` | Walls, floor, ceiling | Mass 100 |
| `fixture` | Shelf, counter, bench | Mass 75 |
| `looseProp` | Box, sign, cup | Movable yes; destructible yes; mass 20 |
| `merchandise` | Shoes, socks | Interactive yes; movable yes; mass 5 |
| `lightFixture` | Ceiling light, lit sign | Mass 30; luminescence 80 |
| `npc` | Clerk, customer | Mass 70 |

| Shared property | Default | Meaning |
| --- | --- | --- |
| Interactive | No | Can be targeted by a future interaction system |
| Movable | No | Can be repositioned by gameplay |
| Destructible | No | Can be damaged or destroyed by gameplay |
| Mass | 50 | Relative weight on a 0–100 game scale |
| Albedo | 65 | Relative surface brightness on a 0–100 game scale |
| Luminescence | 0 | Self-lit appearance on a 0–100 game scale |
| Has texture | No | An image texture has been assigned |
| Color | `#808080` | Base color before lighting and texture |
| Width | 1 m | Object width |
| Height | 1 m | Object height |
| Depth | 1 m | Object depth |

Numeric ratings must be finite and within 0–100; dimensions must be positive.
When actual objects are added to the scene, **mass above zero means visible and
collidable**; these are derived rules, not separate class properties. Objects
with zero mass do not have that requirement. These are data fields for now:
`destructible` does not introduce damage logic and `luminescence` does not
create a light.
Class defaults and object overrides are separate, so customizing one sneaker
cannot change another sneaker's properties.

## Shelves and shoeboxes

`src/world/createShelf.ts` places a brown, five-level open shelf at the
horizontal center of the store, resting on the floor. It is a `fixture` with
mass 90 and a width × height × depth of **3.5 × 2.1 × 0.7 metres** (five, three,
and one grid intervals). Its brown color is `#80502f`. Positive mass makes it
visible and blocks movement through its footprint. Fifteen colored shoeboxes sit across the center shelf. Five side-wall shelves
hold six boxes each, for 45 boxes total. Each has a similar-colored
lid, shoe-size data, and a high-contrast number label on its aisle-facing end.
The original dark grey box remains on the middle level. Its hollow base has mass 4; its slightly wider, shallow
hollow lid is a separate object with mass 1. Both are interactive, movable,
and collidable; the lid stops when its footprint strikes the box walls,
keeping the horizontal position where it was dropped.
Tap either piece to hold it at screen center while looking or walking; tap it
again to drop it vertically onto the first surface below (a shelf board, box,
or floor). A lid lying flat on the box walls rides along when the base is
lifted. A nearby or tilted lid remains separate, and the lid can be picked up
by itself.
Single taps on other surfaces remain inert, and double taps on the floor step.
Objects qualify for pickup when interactive and movable with mass greater than
zero and below 25. Placement lives in the world, outside the object classes.

## Player feet and stock

Look down to see broad, continuous bare-foot silhouettes near the bottom of the
screen. Feet follow player position and heading at floor height. A separate
first-person camera renders only feet/equipment with a tighter field of view
and viewport-aware pitch framing; the store camera and picking stay unchanged.
Feet enter the view through ordinary clipping, without a visibility threshold. There are no legs or
walking animation. Each foot has an equipment slot for independent, removable
objects. Two white socks with purple ankle zigzags start equipped (mass 1 each).
Tap a worn sock to carry it; tap the held sock to drop it. While holding a sock,
tap a bare foot to dress it. Either sock fits either foot. Tap the other worn
sock to drop the one held and pick that one up. An empty foot is otherwise inert.
Dropped socks use ordinary world pickup and vertical collision/floor settling.

`defineShoebox(id, color, shoeSize)` describes a matching box/lid pair;
`createShoebox(scene, definition, position)` builds and places it. Shoe size is
merchandise-specific data, not a shared property of every object. The starter
stock recipe in `createShelfStock.ts` can be replaced by generated data without
changing meshes or pickup registration. Labels use small primitive numerals,
share two materials, and move with their box; they need no canvas textures/fonts.

`createObjectInteraction` offers a `useHeldObject` hook before ordinary pickup.
A handler decides whether the held object is relevant to the clicked target and
can transfer it with `releaseHeld()` or leave it held. Without an applicable
effect, another eligible pickup swaps hands; inert surfaces retain the held item.
`createFootEquipment` supplies the sock/foot rule and foot-camera hit testing.
World picking stays on the store camera. This hook supports later item/target
rules without implementing keys, locks, or any other example now.

## Sneakers and rooms

Each box starts with a matching pair of sneakers in a randomly selected color.
Tap the lid to remove it. Pick up the open box to tip the sneakers toward you,
then tap a sneaker to pick it up. Like socks, sneakers can be carried, dropped,
and worn on either foot. They fit over socks or bare feet; tap a worn shoe to
remove it, or tap it with another shoe held to swap which item you carry.

The sales floor has six overhead twin-tube fluorescent fixtures and a shopper
browsing the east shelves. The entrance is decorative. Tap **Employees Only**
on the north wall to enter the staff room, and tap **Sales Floor** to return.
Held items and footwear stay with you between rooms.

## Checkout

`src/world/createCheckout.ts` places a wood counter near the east wall, a
simple dark POS terminal on top, and a clerk behind it facing the store.
These are static primitives with positive mass and collision. The clerk has
a neck, shoes, and no dialogue, transactions, movement, or other behavior yet.

## Run

Use Node.js 22.12+ (22.x) or Node.js 24+ and npm.

```sh
npm install
npm run dev
```

Open the URL Vite prints. To check from a phone on the same network, run
`npm run dev -- --host 0.0.0.0` and open the printed network URL.

```sh
npm run typecheck  # TypeScript checks only
npm test           # Gesture and headless scene movement checks
npm run build      # TypeScript checks and production output in dist/
npm run preview    # Serve the production build locally
```

The lockfile pins dependency versions; use `npm ci` for reproducible clean installs.
The browser must support WebGL. A startup failure displays a brief explanation;
successful startup shows only the room. Vite is a development/build tool, not a game backend.

## Structure

```text
src/
  main.ts                 DOM entry point and development cleanup
  style.css               Full-viewport canvas only
  config.ts               Room dimensions, viewpoint, rendering constants
  app/startApp.ts          Application lifecycle, render loop, resize, disposal
  engine/createEngine.ts  Babylon WebGL engine and capped pixel density
  scene/createScene.ts    Scene composition and lighting
  camera/createCamera.ts  Camera construction without built-in input handlers
  input/attachPointerControls.ts  Drag/double-tap recognition and cancellation
  objects/objectClasses.ts  Named object classes and shared defaults
  objects/createObjectDefinition.ts  Independent instance data and validation
  world/createShelf.ts    Five-level brown shelf and placement
  world/createShoebox.ts  Reusable open box/lid factory and numeric labels
  world/createShelfStock.ts  Starter stock recipe and interaction registration
  player/createPlayerFeet.ts  Floor-anchored feet, shared shape, and body camera
  player/createSocks.ts    White fabric, cuffs, and purple ankle markings
  systems/createFootEquipment.ts  Worn state, foot picking, and sock/foot effects
  world/createCheckout.ts  Counter, POS, and clerk geometry and placement
  world/createStore.ts    Four cardinal walls and two step-spaced surface grids
  systems/createPlayerControls.ts  Look, floor picking, bounded step animation
  systems/createObjectInteraction.ts  Pickup, carried position, and vertical drop
```

One world unit is one metre. The room is 8 m wide × 14 m deep × 3.2 m high;
Y is up, the floor is at Y = 0, and X/Z = 0 is the room centre. A camera at
1.65 m eye height looks into the room from near the front-left corner. Four colored walls mark the directions: north (+Z) blue, east (+X) green,
south (-Z) orange, and west (-X) purple. Thin floor and ceiling grid lines
are spaced one 0.7 m step apart. Simple materials and lighting keep rendering inexpensive. Pixel density is capped
at 1.5, the canvas resizes with the viewport, and no desktop input API is assumed.
The camera maintains horizontal field of view across portrait/landscape layouts.

The application owns lifecycle and cleanup; the scene composes camera, lights, and
world. Add rooms/objects in `world/` and concrete gameplay modules in `systems/` as
needed. There is no framework or speculative gameplay infrastructure to maintain.

## GitHub Pages

`vite.config.ts` uses `base: './'`, so built asset URLs are relative to `index.html`.
The same `dist/` works at `/FirstPersonShoeStore/` or a custom domain root.
`.github/workflows/deploy.yml` installs locked dependencies, typechecks/builds, and
deploys only `dist/` after each push to `main`. It can also be run manually from
the Actions tab. In repository **Settings → Pages → Build and deployment**, choose
**GitHub Actions** as the source. Publishing the source branch directly serves
uncompiled TypeScript and produces a blank page.

Do not publish the source root or `node_modules/`.
Import future assets through Vite or use `import.meta.env.BASE_URL`
for public assets; avoid hard-coded root-relative URLs. Revisit routing separately
if URL-based navigation is ever introduced.

## Manual smoke check

Open the dev server or production preview: the floor, walls, and ceiling should
form a lit store with six shelves, labeled shoeboxes, and checkout. Resize between portrait and landscape. Drag to look in all
four directions, then double-tap the floor: exactly one short step should result.
A single tap or a drag ending on the floor must not move the camera. Double-tap a
wall: no movement. Try multi-touch and interrupt a gesture by switching apps:
neither should leave controls stuck or trigger a step. Walk toward each wall to
check that movement stops inside the room. Confirm floor picking after rotation.
Verify the floor and ceiling grid squares match a step and the four cardinal
wall colors stay distinguishable.

Try the full fitting loop: lift a lid, take a shoe from the opened box, and equip
it over a sock. Enter and return through the staff doors, then take another step.
