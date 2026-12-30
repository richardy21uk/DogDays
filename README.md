# DogDays

A top-down 3D arena shooter where up to eight cartoon dogs battle with dog-themed weapons. Play against bots, on one keyboard, or online.

**Play:** https://richardy21uk.github.io/DogDays/

## Online play
1. Open the game and click **Host online game**.
2. Copy the join link and send it to friends. No account needed.
3. Joiners take over the bot dogs. Keep the host tab open and visible.

Online play uses direct browser-to-browser connections through PeerJS. Some strict networks may block them.

### Camera views
Press **V** in a match (or the View button on a controller) to switch, or pick one in Settings. The mouse wheel zooms.
- **Whole arena**, **Follow my dog**, **Action** (zooms to fit you and whoever is near), **Behind my dog** (third person, the mouse turns you), **Straight down**.
- Several people on one keyboard always share the whole-arena view. Phones have Follow, Action and Straight down.

### Parties and leaderboards
- You stay in the party between matches and through a refresh or a dropped connection. If the host leaves, the next friend takes over.
- Everyone needs the same version of the game. If a friend can't join, ask them to refresh.
- The friends leaderboard fills in by itself as you play. To switch on the worldwide one, see `LEADERBOARD.md`.

## Controls
- **Move:** WASD  - **Aim:** mouse  - **Shoot:** left click
- **Bite:** right click / E  - **Dash:** Shift  - **Reload:** R
- **Bomb:** hold Q to aim the arc, release to throw
- Gamepads: left stick move, right stick aim, RT shoot, RB bite, LB dash, X reload, hold LT bomb

## Maps, the Road and big matches
- **Pick a map** in Match settings, or leave it on Random for a new one every round. After a match everybody votes between three maps for the next one.
- **Road to Best in Show:** nine matches on your own, one on every map, each harder than the last, with an eight-dog final in the Dog Show hall. Three tries for the whole run.
- **Eight-dog matches** last about twice as long, with more to pick up. Knocked-out players can lob a squeaky toy at whoever is left (throw button).
- **The Bark Blaster has a new design:** a loudhailer with ears, a collar and a lead.
- **Playtest report:** see `PLAYTEST.md`.
- **The code is now split into named files** in `src/`. `node build.mjs` puts them together into `index.html`. See `src/README.md`.

## Ready for the stores (1.24)
- **A Windows version:** the same game in its own window, with full screen, a Quit button and a save file. It plays online with the web version. How to make it: `desktop/README.md`.
- **Steam:** trophies become Steam achievements and saves can follow you through Steam Cloud, once there's an app ID in `desktop/app/store.json`.
- **Store page:** draft text, survey answers and requirements in `store/STORE-PAGE.md`. What's still to do is in `PUBLISHING.md`.
- **First hint:** the first lesson for new players sat on top of the round details. It's now at the bottom of the screen, or lower down on phones.
- **Locked down:** the page now only runs its own code and only contacts the services it needs.

## The best host (1.23)
One player's browser runs each online match. Now the game helps pick whose. (`src/js/online/best-host.js`)
- **In the lobby** everybody's browser times its connection to everybody else's and notes how smoothly the game's running. If a friend would clearly host better, the host is asked whether to let them. Phones, tablets and anybody with the game in a hidden tab are never suggested.
- **Make host**, beside each friend in the lobby, hands over to anybody you like.
- **Handing over** keeps everybody connected to the old host until they've all reached the new one. If anything goes wrong, the old host carries on. Seats, mode, map and match settings come along, and the old invite link still works.
- **If the host leaves**, the best remaining player takes over, not the next one in the list. Somebody on an older version in the party means it goes by seat order, as before.

## Ready-to-publish check (1.22)
- **Credits:** the people behind the real dog barks are now named in the game, as their licence asks. There's a link to the full list.
- **Privacy:** a plain notice in the game and in `PRIVACY.md`. Playing alone contacts nothing but the page itself.
- **First screen:** says the game has cartoon violence and blood as well as flashing lights, and where to turn them down.
- **Icon, sharing picture and install:** a proper icon, a picture when the link's shared, and `manifest.webmanifest` so it can be installed.
- **Winner's close-up:** lower camera so hats don't hide faces. The postman, pickups and props no longer get in front of it. The trophy's white square is now a small glint.
- **Reduce flashing** also calms the Thunderclap knockout effect.
- **Tidier:** the camera message no longer covers the round details, and the relay boxes in Settings no longer show the game's own key.

## Outfits, close-ups and showpieces (1.21)
- **Wardrobe:** show everything, only what's yours, or only what you can buy now. **Surprise me** picks a random outfit from what you own. Five slots save whole outfits.
- **Winner's close-up:** after each round's kill cam the camera goes in on the winner and names what they're wearing. It uses a pause that was already there. Cat Waves and timed modes have no rounds, so no close-up. (`src/js/game/round-star.js`)
- **Showpieces:** eight kinds of paw print and seven knockout effects, 800 to 3,500 bones. Everybody online sees them if they have this version. In Cat Waves the knockout effects go off when a boss or captain goes down. (`src/js/game/showpieces.js`)
- **Daily bones:** each daily challenge pays 30, and all three pay another 60.
- **Lighter dogs:** dogs that are small on the screen have fewer layers of fur, and parts too small to see aren't drawn. Graphics on High keeps all the fur.

## Quicker loading (1.20)

- The game's now three files side by side: a small `index.html`, `game.js`, and `lib/three.js` with only the parts of three.js that get used. Browsers keep the compiled code between visits, which they can't do for code inside a page.
- Building needs `npm install` once (esbuild, which shrinks the code), then `node build.mjs`. `--plain` builds without it, and `--single file.html` puts everything in one page for the tests.
- Textures: the noise and the bump maps are worked out by background helpers (`texMaths` in `art/textures.js`), several pictures at once. The results are the same to the pixel as doing it on the spot.
- First time in, what the menu's camera can see is painted first. The rest has a small soft stand-in and is finished in the first second or two (`seenFirst`, `texQuick`).
- Shaders start compiling while the painting's still going, and the ones for shadows and bloom are included. They used to be left for the first frame.
- Each piece of a dog keeps only its own points: 191,000 in all, down from 1,046,000. `castIn` and `mergeVertices` are quicker versions of the ones in three.js.

## Wacky wardrobe (1.19)

- 1.19.2: every costume checked on every breed. Measuring rays that slip down a seam in the mesh are tried again (this squashed hats on the poodle). `COAT` in `hats.js` says how far each coat stands out, and neckwear, capes and straps sit on top of it. Hats in `FLATTENS` press the fur flat underneath. Curly tails are carried lower under a back item (`TAIL_DROP`). New heart, star and ski-goggle models and a new wind-up key.
- 1.19.1: a chimney or barbecue that the wardrobe camera hides stops smoking too. Chimney smoke comes out of the pots, at the same rate on any screen.
- 42 new things to wear: 16 hats, 9 glasses, 7 for the neck, and a new Back slot with 10.
- The models live in `src/js/art/wacky.js`; the finishing touches for each are in `src/js/art/wacky-details.js`. An item is a function that gets a kit: a still group, moving groups, a per-frame hook, and helpers for the neck, head strap and body.
- `k.tiny()` is for sparkles, drips and puffs. They're only drawn when the camera is close.
- The Back tab turns your dog round so you can see what it's wearing.
- Hats that sink into a poodle's topknot are cut bigger and sit higher (`ROOMY` and `LIFT` in `hats.js`).
- The online version number is unchanged. The new slot is sent last, so an older page ignores it.

## Bug, balance and clean-up pass (1.18)

- **Cat Waves on your own or in a pair** was far harder than with four: bosses took two to three times as long and hits were just as heavy. Packs of one, two and three now face weaker bosses (`packHp`) and softer hits (`packBite`). Four and up are unchanged.
- Snowy Kennels is a little calmer, and tennis balls gain a little less each time they bounce to another cat.
- **Versus modes:** the frisbee does slightly less damage. Snort Stun recharges slower; Howl Frenzy, Wiener Tunnel and Belly Flop recharge faster.
- **Fixes:** bark colour buttons are bigger on touch screens, the "?" map tile is easier to read, and lampshades and spotlight beams are open at the bottom.
- **Code:** unused variables and functions removed, and test-only hooks now go through one helper (`testHook` in `core/helpers.js`), which the real page throws away.

## Gibs and gore in Cat Waves (1.17)

- A switch of its own (Set up Cat Waves, Settings > Game, and the pause screen). It follows the Knockouts setting until you change it, and only affects your own screen (`waves/gore.js`).
- Enemies are sliced into pieces of their own models. Bosses lose parts as they die. A downed dog loses an arm and a leg until it's rescued. Machines leak oil or splinter instead.
- Pieces and stains travel with the ground, darken once they land, and are capped (fewer on Low).

## In the doghouse, and rebuilt bosses (1.16)

- Losing Cat Waves no longer shows the winners' podium. The pack sits in the mud under its own rain cloud while a cat dances on the doghouse roof with the trophy (`waves/doghouse.js`). Winning is unchanged.
- King Chestnut, the Lawn Meower, the Forklift, the Mixer and the Gander are rebuilt (`waves/bossremade.js`). King Chestnut now rides in a walnut-shell cart with his nuts heaped in front of him.
- Other bosses had floating, hollow or badly placed parts fixed.

## Knocks and falls in Cat Waves (1.15)
- Stay too close to a boss, a halfway boss, a captain or one of the giant cats and it winds up and throws everybody off it (`shoo` in `waves/bosses.js`, `stepNear` in `waves/knocks.js`). A ring fills up for about a second first, there's always time to walk out, and a worn-out boss never does it
- A dog that's hit flinches away from the hit. Two hits close together, several things at once or something heavy make it stumble: about three quarters of a second of not shooting and barely steering, and nothing can hurt it meanwhile
- Going down is a proper fall: slow motion, the camera moves in, the dog goes right over backwards, the gun flies off, and a paw reaches up. Rescued dogs flip back on to their feet. Out for good, and they float off up a shaft of light. Calmer visuals turns the bars and camera off
- Going down costs you: both weapons drop a level (golden goes back to level 5), timed power-ups stop, one puppy leaves and half your power bar goes. Upgrades picked between waves stay
- Online version 26: everybody needs the new version to play together

## Weapon effects tidy-up (1.14)
- Every shot has one clean trail (`fx/shot-trails.js`): a thin ribbon that follows where the shot has really been, bends round a bounce, comes to a point, and catches the shot up when it lands. It replaces the fog blobs, flat wedges and streaks, in every mode
- A thin rim of light and a soft shadow on the ground instead of a thick glow, so you can see the ball, bone or flea itself
- Shots landing on the same spot keep one burst going instead of piling up see-through stars
- The sniper's beam and aiming line start at the gun and fade out at both ends
- Looks only: damage, speed and range are unchanged

## Water (1.13)
- The Hydrant Hose has a new jet in every mode (`fx/water-jet.js`): streaky, see-through water that starts at the tip of the nozzle, spreads and breaks up as it goes, sheds drops and mist, throws spray off whatever it hits and wets the ground
- Burst Main is a rolling wave instead of blue puffs, three-way fire is three proper jets, and the pups' water is drops
- Water that hits something no longer sets off a comic star
- Looks only: damage, range and rate of fire are unchanged

## Asset pass (1.12)

- Bosses checked in the middle of every attack: nobody's head goes through their machine, and every driver's face can be seen. Hat brims, flags and sails are no longer invisible from one side (`surf` in `src/js/waves/bossart.js`).
- Less glow on shots, trails, bursts, cat shots and bright objects, in every mode.
- Props move: trees sway, swings and seesaws swing, washing flaps, fans and vents spin, fish swim, fires flicker, fountains run, kettles steam. Some pick up when a dog runs past. `src/js/arena/prop-life.js`. Not on phones or on Low.
- Every prop checked from three sides. Fixed: fountain water, mast dishes, trolley handles, cart wheels, tunnel, treasure chest, barbecue lid, spring duck. Sandcastle and jet ski rebuilt with more detail.

## Weapons and weapon effects (1.11)

- Every shot has a glow, a dark edge and a tail, so it reads from the match camera on every map. Effects grow with the distance to the camera. `src/js/fx/weapon-punch.js`
- Hits land with a comic burst in the weapon's colour. Bites have snapping jaws. Explosions, scorch marks and stink clouds are redone.
- Live bombs show the size of their blast and blink faster as the fuse runs out. Squeaky ducks mark the dog they're after. Everybody can see an Acorn Sniper's sight, faintly.
- Tennis balls hit 18% harder with each bounce and change colour as they heat up. The Bone-merang rebounds off the arena wall and comes home, and catching it gives you that throw back.
- Hydrant Hose damage 4.2 to 5, Frisbee Disc 36 to 34, Bone-merang 36 to 30.
- Cat Waves keeps the shots it got in 1.09.

## Fur in matches (1.10)

- Dogs now have real fur during a match, in every mode, not only on the menu, in the wardrobe and on the podium. Each breed keeps its own coat length: short on the pug, long on the golden.
- The fur is shorter under hats, scarves, bandanas and collars, and left off the body under a cape, so nothing pokes through.
- Settings > Picture has a "Fur in matches" switch. It is never used on phones or on Low. On Auto it is the first thing to go when the frame rate drops.

## Cat Waves weapons and power-ups (1.09)
- Every shot your pack fires has its own colour, a dark edge and a tail, and nothing can crowd it off the screen. Yours are strong, friends' are softer
- Each weapon has a clear job: point-blank kibble makes cats dizzy, tennis balls heat up as they bounce, catching bones in a row makes them bigger, frisbees wipe out cat shots, fleas jump to the next cat, soaked cats take more from everyone, and a fully charged acorn hits harder with every cat it goes through
- Four big power-ups: Three-Headed Dog, Big Dinner, Nap Time and Popcorn. The time left shows above your health
- Puppies carry a small one of whatever you're holding, shields burst when they break, the leash works on your own too, and a Weapon up makes you fire faster for a few seconds
- Cats and bosses are a little tougher to match
- Other modes are unchanged

## Cat Waves, cleaned up (1.08)
- Nothing sits where the cats arrive any more. Notes go down the right, tips and captions along the bottom, and the pack attack name is a ribbon instead of a curtain over the whole screen
- Pickups are real models that turn over a pool of light: heart, golden bone, bomb, chain links, shield, puppy
- Big blasts and shockwaves no longer white out the fight, and the rings on the ground are finer
- The beach and snow are a shade darker, so shots and cats stand out. The tide has proper foam and depth
- The moving floor is a real conveyor belt with slats, rails and hazard tape
- The kitchen and dog show have rugs, spills, medallions, rosettes and more on the floor. No more daisies growing on the road
- You can see where you are in the power cut
- Puppies come in three coats
- Losing a run no longer ends with confetti and a Champion sign

## Real howls, real fur and faces (1.07)
- Howls are a real husky now, and other dogs answer. Yelps, panting, cats, crows, songbirds, crickets, thunder, car horns and applause are real recordings too (all public domain, listed in THIRD-PARTY-NOTICES.md)
- Dogs have real fur wherever you see them close up: menu, wardrobe, podium and victory poses. It is off on phones and on Low
- Portraits of every dog on the dog buttons, score cards, Cat Waves pack list, results and awards; the wardrobe shows your own dog trying on each item
- Fog no longer hides the dogs, nights on the junkyard and rooftop are brighter, and indoor Cat Waves maps have proper light and shadow
- In a boss fight, notes appear at the side instead of over the boss

## New bosses, paw prints and tidier birds (1.06)
- Every Cat Waves boss has a new model: real fur, eyes that follow you and blink, moving brows and tails, turning wheels, engine smoke and flames
- Damage builds up through a fight: soot, chipped paint, plasters and bandages, smoke, and parts that fly off
- The tallest bosses are a little smaller and stand a little closer, so their faces stay on the screen
- Dogs leave paw prints on every map, in Cat Waves and in every other mode
- Pigeons fly in a proper V, and one flock waits for the last one to clear

## Every call recorded (1.05)

- All 97 `call-*.mp3` clips are in `voice/`, so every boss, surprise and hazard has its own line and the stand-ins aren't used.
- New calls: the sort of run (today's, boss rush, short, on your own, carrying on), each twist, nine or no spare lives, a boss getting angry or nearly beaten, Whiskers slipping off, runs finished, best scores and dog levels. They wait for a gap (`callSoon` in `audio/callouts.js`) instead of talking over anything.

## Rocket cats (1.04.1)

- Rocket cats have flames and leave a trail of smoke (`rocketFire` in `waves/view.js`): a small flame while they roll up, bigger while they line up on you, full blast when they go.

## Boss music in Cat Waves (1.04)

- `audio/boss-music.js`. A halfway boss gets the map's own tune in a minor key, faster, with bigger drums. An end boss gets one of three new themes (gallop, stomp, chase), answered by the map's instrument. Mr. Whiskers has his own.
- It follows the fight: a rise as you run in, holding back while the boss arrives, building with each phase, dropping out while the boss is worn out, a push when it's nearly beaten, then a dead stop and a fanfare before the map's tune comes back.
- In the last fight each old friend brings their own theme, and his last life is down to a heartbeat.
- Friends hear the same thing: every browser works it out from the boss it can see. Songs are made ahead of time, one at a time, while the wave is still going.

## Loading with a saved run (1.03.1)

- 1.03 did not load for anyone with a saved Cat Waves run: the run was read before `waves/setup.js` was ready to check it. It is read at the end of that file now. Before a release, load the game with an old save as well as an empty one.

## New front page and Cat Waves set-up (1.03)

- `ui/front.js` lays out the main menu: pick a mode on the left, with only the options that mode uses underneath; your dog, wardrobe and friends on the right; everything else in one row under Start. It opens on the mode you played last.
- `waves/setup.js` holds how a Cat Waves run is set up. `catSet` is what the menu says, `cw.set` is what the run in progress was started with (saved with the run, so carrying on keeps it).
- Options: full run, short run (three waves) or boss rush; how tough the cats are; 1, 2, 3, 4, 6 or 8 dogs; how good the bots are; spare lives; starting weapon; a twist; order of the maps; starting wave.
- The cats' toughness (`catSet.diff`) and the bots' skill (`difficulty`) used to be one switch. They're separate now. Today's run is always Good Boy for both.
- With a twist or nine lives a score doesn't count as a best score.
- Friends are told the run type, first wave, lives and twist in `cwO`.

## Bark colours in Cat Waves (1.02)

- Pick what colour your Bark Blaster fires: blue, green, purple, aqua, pink, lime, white or rainbow. It's under the Cat Waves description on the menu, and friends have it on the joining screen. The flash and the splash match.
- Bots take colours nobody has picked, so a pack is always a mixture. No red or orange, because those mean danger (`waves/barkcolours.js`).

## Learning it, closer in, and reasons to come back (1.01)

- **One new thing at a time.** Every mode now teaches as you play (`ui/coach.js`). A button you haven't met isn't on screen yet, though it still works. Each browser remembers what its player has learned, so a new friend gets the lessons in an old hand's game. **Teach me as I go** under **Choose a wave** brings them back.
- **Closer camera in Cat Waves.** The new Standard view follows your dog from about a third nearer, and pulls back to fit you and the boss. The old view is still there as **Whole track**. Press V to change.
- **Things on the ground.** Every track and boss arena has marks and small things lying about: footprints, chalk drawings, puddles, tyre marks, buckets and spades. All flat or ankle high, so nothing looks like something to dodge (`waves/dressing.js`).
- **Today's run.** Three waves of Cat Waves with the same maps, two weapons and twist for everybody until midnight. Finish it for 60 bones and a daily streak. Works in a party.
- **Dog levels.** Each dog levels up as you play it, shown as "Lvl 5" on its button. Earns three name tags, a laurel wreath and a medal to wear. No dog gets stronger.
- **Leaderboard** has two new tables, Today's run and Cat Waves. The worldwide one is still waiting for a score server: see `LEADERBOARD.md`.
- **Hard is a slope.** Cats start at two thirds of their bite and build to all of it by the last wave, each spare life lost takes some off until the next wave, you start with three spare lives, and every third wave earns one. In test runs a casual pack now reaches wave 5 to 9 and wins about one in six; before, it lost between waves 3 and 6 every time.

## Bosses with real moves, real barks and a sound pass (1.00)

- **Every boss and halfway boss attacks with its body**, and what flies out makes sense. `waves/bosses.js` has a wind-up, strike and recovery for each move, and shots leave from the paw, mouth, cannon or tool that threw them. Everybody online sees the same pose.
- **Admiral Fluffbeard** turns his ship side-on and fires yarn from each cannon in turn, then comes about for the other side.
- **The Abominable Snowcat** retches and coughs up furballs. They burst, and leave a slimy puddle that slows you down.
- **The pups** stand either side of wherever you're aiming, and their shots meet at your cursor.
- **Real dog barks**, a different dog for each breed, four or five takes each. A new bark cuts off the last one. Credits in `THIRD-PARTY-NOTICES.md`.
- **Sound pass.** All 241 made-up sounds were measured the way an ear hears them and 88 re-levelled. Sounds that were nearly all bass can now be heard on a phone or laptop. New sounds for all the boss moves.
- **Your own recordings.** Put `<sound>-<take>.mp3` in `sfx/`, run `node build.mjs`, and it takes over from the made-up sound, trimmed and levelled by itself (`audio/real-sounds.js`). `tools/sound-maker` makes the ones that are wanted on a PC with an NVIDIA card.
- **Fixed:** cats in a Cone of Shame looked like black discs.

## Cat Waves: shoot all the way round, proper parachutes, more call-outs (0.99)
- **Aim anywhere.** Shots used to stop at 70 degrees either side of straight ahead. They now go wherever you point, to the side and behind you, with a mouse, a controller or a thumb. The Bone-merang comes back from any direction.
- **Parachutes.** The lines run from the edge of the canopy to a pack on the cat's back, and stay joined as it swings.
- **The announcer calls more.** Every boss, every Cat Waves surprise, captains, knock-downs, spare lives and last lives, plus arena hazards in the other modes.
- **Adding recordings:** `announcer-lines.json` lists what each call should say. Put `call-*.mp3` files in `voice/` and run `node build.mjs`; until a line is recorded, a short clip from the first session plays instead.

## Cat Waves: balance pass (0.98)
- **Upgrades last the whole run.** Weapons used to be golden by the end of wave 1. They now climb about a level a wave and top out around wave 6 or 7. The next pip on the weapon bar fills up as you go.
- **Fewer pickups, worth more.** Less than half as many drops, shields are rarer, and treats turn up more when the pack is hurt.
- **All nine weapons do about the same damage at each level**, and so do their power shots. The bone could be thrown far too fast once it threw three at a time; fixed.
- **Difficulties mean something.** Sleepy and Easy are relaxed, Normal knocks you down now and then, and Hard can be lost. Each has its own number of spare lives.
- **The harder route is no longer the easier one.** Golden weapons used to outweigh its tougher cats.
- **Maps evened out:** Snowy Kennels is calmer and less slippery, Junkyard and Vet Clinic are busier. Bosses take a similar time for four, six or eight dogs.
- **Fixes:** online, everybody now takes damage at the host's difficulty; opening a crate during a golden wave no longer keeps the gold for good.

## Whole-game inspection: finer props, floors and a new winners' stand (0.97)

- **`art/finer-props.js`** rebuilds the plainest things in the arenas, using the kit and the surface material from Cat Waves: crates, swings, seesaw, slide, hoop, bird bath, waiting-room chairs, kitchen table, solar panels, the health treat, and everything that lies on the floor (flowers, bouquets on the Dog Show carpet, puddles, oil, ice, leaves, shells, starfish, nuts and bolts, towels, paddling pool, toys, bowls, papers, vegetables, flour). Footprints are unchanged, so cover and layouts are as they were.
- **The postman** you call in a match is the new one from Cat Waves, and he walks. His poses are made while the menu is idle.
- **Floors.** A proper frozen pond at the Snowy Kennels, raked sand with a paw at the beach, worn paint and woven carpet elsewhere.
- **Winners' stand** with columns, a red carpet and rosettes. Tall trees can no longer stand between you and the winner.
- **Snow** settles on the rocks, the mountains have rock faces and gullies instead of square patches, stone has thin joints instead of black straps, and the pigeons' colours blend.
- **Fixed:** big white squares when the sun caught a wet floor (the glow is capped in `game/extras.js`); overlapping text and buttons on small screens in the menu, the countdown, the kill cam and the results.

## Cat Waves: five cameras, a new postman, and a model and texture pass (0.96)

- **Cameras.** Classic, From above, Low, Close up and Behind my dog. V, the View button on a controller, the camera button on a phone, or Choose a wave on the menu. Remembered for next time. `CW_VIEWS` in `waves/world.js`. No view can see further than where things set off from, so nothing pops in, and arrows point at anybody off the edge when the camera follows you. Two people on one keyboard share the views that show the whole track.
- **The postman** is new: a proper uniform, cap, satchel, letters, face and hands. **The Postmaster General** has a greatcoat, gold braid, a sack of post and a giant rubber stamp, and his cardboard boxes have gone.
- **Every cat, boss and creature** has smoother shapes, rounded edges and a real surface: striped fur, feathers, woven cloth, wood grain, card, brushed metal, gold and leather. One material works it all out from what each part is made of (`KIND` in `waves/models.js`). The umbrella cat's umbrella is finally one umbrella.
- **The crowd** at the Dog Show run is dogs instead of coloured balls.

## Cat Waves: captains, close calls and no dead air (0.95)

- **No more empty track.** The game watches how many cats are about and sends the next lot early if the track is about to empty. `cwWant` in `waves/captains.js` sets how busy it gets.
- **Captains.** From wave 2, one crowned cat turns up in each stretch. Cats near it move and shoot faster, and it calls for reinforcements. Beat it and the others fall about in a daze.
- **Close calls.** A shot that only just misses you charges your power bar. New upgrade: Daredevil.
- **Worn out.** After its biggest moves a boss stops for breath and takes half as much damage again.
- **Easier to read.** Health bars on the bigger cats, points that pop up, a trail on the boss's bar, a timer under your streak, one message at a time, and pick-up messages at the top instead of over the dogs. Fixed the wave title hiding behind the team list on phones.
- **Feel.** Controller rumble, red edges and a heartbeat when you're nearly out, and stronger music for captains and set pieces.
- **Hard** is harder: hits hurt more, cats shoot more often, and there are more of them.

## Menu: nothing in front of your dog

On the main menu, any prop standing between the camera and your dog (a trophy cabinet, an ice wall, a tunnel) is taken away while the menu is open, for the whole sway of the camera. Everything is back in its place before the match starts.

## Cat Waves: nothing pops in, a slower pace and new enemy shots (0.94)

- **Nothing pops in.** Scenery, cats, bosses and pickups now start well past the furthest point any screen can see (`CW_FAR`, `CW_SIDE` and `CW_GONE` in `waves/data.js`) and roll or run into view. On the rooftop, cats climb over the edge.
- **A slower pace.** The ground moves 20% slower, cats and their shots 10% slower, and groups and attacks come a little further apart. `CW_PACE` in `waves/data.js` sets it.
- **Enemy shots** are models with glowing tails instead of flat circles: spirits, fish, yarn, milk, claws, throwing stars, acorns, letters, honks and cat bombs. `waves/catfx.js`
- **Ground warnings.** Circles bring down a giant paw. Lanes get running arrows, then a paw rakes the whole lane. Lasers charge up first.

## Vet Clinic windows

- The windows round the clinic were almost up at the ceiling. They now sit just above the bench, below the green stripe, in line with the cages and cabinets.

## Cat Waves: ways in, link shots, choosing your route, and a proper ending (0.93)

- **Cats arrive from everywhere.** They leap the fence, dig up through the ground (or lift a drain cover on hard floors), parachute in, burst out of the scenery, stroll in from the side, or run up from behind. Each has a warning: rustling, a mound, a circle on the ground, red paw prints. Nobody can hurt you until they've landed. Only about one in ten still walks on from the top. `waves/arrive.js`
- **Enemy sounds.** `waves/catsounds.js` has about 70 new ones: one for each kind of shot, a warning and an impact for beams, lanes and spots, ticking mines, arrivals, knocks while you hit the bigger ones, a send-off for every enemy, and a voice for each boss.
- **Learning it.** First time through, wave 1 is shooting, wave 2 adds power shots, wave 3 adds pack attacks, with one short prompt each. "Teach me as I go" in Choose a wave turns it on or off.
- **Link shots** replace passing shots. Line up with a friend, both shooting the same way, for about a second, and one enormous shot comes out. More dogs in the row make it bigger.
- **Pack attacks** only get the slow motion and title card with four or more ingredients.
- **Saved runs.** Saved at the start of each wave. "Carry on your run" on the menu, and Retry, bring back weapons, upgrades, score, lives and route.
- **Choose your route.** After an upgrade the pack votes: an easier map and a spare life, or a harder one with golden weapons for that wave. The Dog Show is always last. The Road is unchanged. `waves/journey.js`
- **The last fight.** Mr. Whiskers slips off twice and sends in bosses you've already beaten. His last life takes a pack attack from everybody standing. If it doesn't come off, fewer are needed next time. `waves/finale.js`

## Cat Waves: everything dogs bark at, and pack attacks (0.92)

- **Nine new troublemakers besides the cats:** squirrels who steal your pickups, postmen who throw the post but run from dogs who get close, birds who aim from above, charging geese, vacuum cleaners that pull you in, bikes, a doorbell that keeps bringing visitors, hedgehogs who curl up, and gardeners with leaf blowers.
- **Four new halfway bosses** may turn up instead of the cat you expected: King Chestnut, the Postmaster General, Gander the Terrible and the Dust Devourer. Seven new set pieces too.
- **Pack attacks.** Use a power shot or special and everybody has a few seconds to add theirs, for half a bar. The mix decides what happens and every dog makes it bigger, from two ingredients up to sixteen. 22 pairs have names of their own, such as Flea Bath, Duck, Duck, Goose and Thunderstorm.
- **Pass your shots.** Shoot through a friend's ring and your shot picks up part of their weapon.
- **Hand-me-downs.** A full weapon passes its upgrades to whoever needs them most. When everybody's full, weapons turn gold.
- **Pack card.** The third upgrade is the same for everyone. If half the pack takes it, the whole pack gets it.
- Mixed weapons make everyone hit harder, and so does standing by a dog with the same one.
- **Presentation:** slow motion and close-ups for pack attacks, end bosses and knockouts, a rank from S to C for every wave (shown when you choose a wave), and new sounds.
- Everyone needs to refresh before playing online.

## Cat Waves: hold to fire, power shots and a track that fights back (0.91)

- **You pull the trigger.** Hold the left button, Space or RT to shoot, or push the right thumb on a phone. Dogs run a bit faster while they aren't shooting. Automatic fire is still there under Choose a wave, switched off.
- **Weapons reworked for this mode:** the blaster lands a big bark every sixth shot, kibble shoves cats back, tennis balls hit harder with each bounce, bones can be caught and thrown again at once, fleas speed up as you hold, the hose pushes, and the acorn charges.
- **A power shot for every weapon** on E or right click (RB on a controller, with bombs on LT as usual) once the bar fills, such as Mother Duck, Buzzsaw and Burst Main.
- **Scenery you can use:** things explode, roll over cats, bounce you into the air, spray fountains, spill tennis balls or hide treats. Benches and crates stop cat shots. Cats are terrified of cucumbers.
- **Each map has a twist:** runaway mowers, tides, black ice and snowballs, traffic, size-changing medicine, conveyor belts, storms, and the Dog Show judges changing the rules.
- **14 set pieces** turn up along the way and get sillier: stampedes, a conga line, a catnip party, a power cut, cat towers, a wooden dog, bath time, no gravity, a piano recital and more.
- Five new kinds of cat target, two new upgrades, and tougher cats and bosses to match.
- Everyone needs to refresh before playing online.

## Cat Waves is now a run and gun (0.90)

A vertical scrolling shooter for up to eight dogs, on foot, seen from a slightly tilted 3D camera. The other modes haven't changed.

- **Nine waves, one per map.** Run through scenery made from that map's own houses, trees and props, beat a halfway boss, run on, then fight the end boss inside the real arena. 18 bosses in all.
- **The same nine weapons as every other mode**, with the same models, shots, trails and sounds. Each has five levels here and nobody has to reload. Carry two and swap with R.
- **Aim with the mouse or right stick**, up to 70 degrees either side of straight ahead. 
- **Dodging:** only the white dot on your dog can be hit, and a dash passes through everything.
- **Playing together:** everyone can take every pickup, dogs who go down can be rescued, spare lives are shared, and two bark bombs at once make a Pack Howl.
- **Pick one of three upgrades** after every wave. Choose a wave on the menu to start further in.
- Everyone needs to refresh before playing online.

## Full balance pass (0.80)

Measured with several thousand bot rounds, changed, then measured again.

- **Turn order:** dogs now take turns being updated first, so no seat wins close calls more often.
- **Bot personalities** only show during a fight. The Sharpshooter used to back away from pickups and the closing ring, and almost never won.
- **Specials** are far closer together. Charge, Tunnel, Belly Flop and Twirl hit a little less. Snort is ready sooner. Slide hits harder. Doge Blink lands with a full Bark Blaster and fires fast for just over a second. A charging dog shrugs off most damage.
- **Weapons:** the Hydrant Hose is now worth picking up. Flea Flicker and Frisbee hit a bit harder, Tennis and Kibble a bit softer, and the Ball Cluster has a bigger bang.
- **Power-ups:** Big Dog protects less. Zoomies lasts longer and speeds up reloading.
- **Modes:** Hot Potato has shorter fuses with more dogs, King of the Hill has a target you can reach, and Cat Waves grow with the pack and get tougher later on.
- **Puppy bots** are slightly sharper, so the step up to Good Boy is smaller.
- **Fixed:** picking up a weapon you already had in gold could throw an error.

## Big matches (five to eight dogs)
- **Safer starts:** something solid stands between each starting place and the next.
- **More cover** in the Kitchen, Vet Clinic and Backyard BBQ: prep islands, baker's racks, folding screens, waiting-room seats and rose trellises. Every map now adds big pieces until long sight lines are broken up.
- **The ring starts sooner:** 25 seconds with eight dogs, 35 with four.
- **Better weapons by the walls:** nearly half the pickups land near the edge, with a gold ring round them.
- **Automatic camera:** follows your dog with six or more, shows the whole arena with fewer. Picking a view yourself turns this off. Panels fade when a dog is behind them.

## Practice yard and silly rules
- **Practice yard** (main menu): swap between all eight dogs and nine weapons on the spot, with specials, throws and ammo that never run out. Three dummies stand still, move or fight back, and the panel shows your last hit, the last three seconds and how long a knockout took. Keys: `[` `]` for dogs, `,` `.` for weapons. On a controller, D-pad left and right for dogs, down for weapons. The step-by-step lesson is in here too.
- **Silly rules** (Match settings): bites only, giant dogs, tiny dogs, moon gravity, slippery floor, special frenzy, same special, or a surprise each round.
- **Four-dog rounds last longer**, about 30 seconds between bots instead of 21.
- **Doge Blink's fake dog** wears the real one's name tag.

## Special moves, reworked
- **They hurt now.** Landing one takes 15 to 20 health instead of 3 to 7 (Fancy Twirl: 9 a slap). Bots use all eight; before, four of them never used theirs.
- **Loaf Slide:** ready again in 10 seconds instead of 14. **Doge Blink:** leaves a fake dog behind that draws fire. **Snort Stun:** blows shots and bombs back. **Fetch Charge:** slam a dog into a wall and it stays down. **Wiener Tunnel:** press again to pop up when you like, and the ground rumbles first. **Howl Frenzy:** hits heal you a little. **Belly Flop:** a real leap to where you aim. **Fancy Twirl:** safe for the whole spin, and it bats shots back.
- The big hits crouch for a moment first, so they can be dodged. A chime and a flash tell you yours is ready, and landing shots and bites shortens the wait.
- All the numbers are at the top of `src/js/game/specials.js`.

## Release audit

- Memory: arenas you haven't seen for a while are now released, so a long session stops growing.
- Online: friends' names are always shown as plain text, bad data is ignored, chat can't be flooded, and rude words are hidden by default (Settings, Game, Chat from friends). Opening an invite during a solo match now works.
- Controller: B closes Settings properly, and the cursor skips text boxes.
- Large text fits every screen size. A flashing-lights notice shows while loading. Credits show the version.
- See `PUBLISHING.md` for what a store release still needs, and `THIRD-PARTY-NOTICES.md` for licences.

## The Dog Show's grand hall

- The hall has panelled walls, tall windows, a balcony of spectators, a vaulted roof with a skylight, chandeliers, breed-group banners and corner trophies.
- Over the stage is a lit Best in Show sign, opposite it a clock that keeps real time, and on each side a big screen showing the leading dogs and the sponsors.
- The photographer's flash reaches 7.8 (was 6.2), and he takes aim almost to the edge of his ring.

## Tidy screens and a real announcer

- **Announcer**: 180 recorded lines in `voice/`, one small file each, loaded as a match needs them. File names are the line in lower case with dashes. Volume, on/off and a test button are in Settings, Sound.
- **During a match**: every dog's health and round wins in one strip at the top; your own health, weapon, ammo, dash, throw and special move (with its key) bottom left.
- **How to play**: a new page with the basics, controls, modes, special moves and keys for sharing a computer.
- **Settings and Match settings**: sorted into tabs and groups, one option per line. The wardrobe is tiles in tabs, each showing how to earn it.

## Balance

- Dog-on-dog damage is a third lower. In computer-only test rounds the typical round went from 13-15 seconds to 22-24.
- Six pickups hit harder than before: kibble, tennis, squeaky, bone, frisbee and flea. The sniper is unchanged.
- The Hydrant Hose pushes nearly twice as far.
- Loaf Slide: no free reload, a shorter stun, only the first half ducks under fire, and a 10 second wait. Doge Blink is ready again in 6.5 seconds.
- Everyone in an online match needs this version: refresh the page if a friend can't join.

## Skyline, cone and a later ring

- The park's city fades into the hills through haze, with suburbs and trees in front of it. Every skyline has finer windows.
- In the behind-the-dog view, the Cone of Shame is a round opening centred on the crosshair, so it follows where you look.
- The ring starts closing at 35 seconds (was 20) and reaches its smallest at 115 (was 95). Deathmatch adds 20 seconds to both.
- Everyone in an online match needs this version: refresh the page if a friend can't join.

## Sun, moon and proper weather

- **Time of day:** morning, noon, sunset or night on the six outdoor maps, picked at random each round or set in Match settings. Street lamps, house windows, city lights, the sea and the wildlife follow it. The clinic and kitchen change at their windows.
- **Weather:** rain, thunderstorm, fog, sandstorm (beach only) and blizzard (snow only), all redrawn. Also in Match settings: random, always clear, or one kind.
- **Thunderstorms:** just under half of all rain. A bolt occasionally hits the arena: the ground crackles for about a second first, then it does up to 66 damage and a stun, both fading to nothing about 7.5 units away. A shield blocks it.
- Sandstorm and blizzard gusts push dogs; rain, storms and blizzards are slippery; computer players can't see far in fog, sand or snow.
- The reduce-flashing setting softens lightning.
- Everyone in an online match needs this version: refresh the page if a friend can't join.

## The photographer, far horizons and true-to-size arenas

- **Dog Show photographer:** a terrier with an old press camera rides on the back of the judge's buggy. While his bulb is lit, any dog the buggy passes (beside or behind, not ahead) is dazzled for under a second and stunned for a moment. He then has to fit a new bulb, which takes about two and a half seconds. Cover blocks the flash. The calm screen setting makes it much softer.
- **Far horizons:** hills, woods, villages, mountains, islands and layered skylines fill the distance on the six outdoor maps. Bad weather hides them.
- **True to size:** about 50 objects resized to match the dogs, six new tall landmarks, and larger houses, trees, lodges, containers and hotels outside. Every match has at least two landmarks.
- **See-through:** anything tall that hides your dog turns to glass until it is out of the way.
- Everyone in an online match needs this version: refresh the page if a friend can't join.

## New trees, a proper golf buggy and tidier arenas
- New trees on every map that has them: oak, maple, cherry, birch, willow, poplar, fir, coconut palms, stone pines and bare trees in the junkyard. Leaves move in the wind.
- Dog Show: the judge drives a new buggy with turning wheels, and holds up a very low score.
- Vet Clinic: a different thing in every bay (pens with sleeping patients, X-rays, surgery doors, fish tank, notice board). Kitchen windows have a view.
- Rooftop, snowfield, garden corners and junkyard filled out. 16 objects remade, from the igloo to the tiki bar.
- Everyone in an online match sees the same trees, flowers and labels in the same places.
- Fixed snow pines and beach umbrellas that could be drawn outside the wall, leaving an invisible obstacle in the arena.
- Park paths, lake edge and planting no longer run into each other, and dogs keep their heads out of the walls.

## Thin ice, the seafront and better dogs
- Snow: the ponds crack if you stand on them, then give way. You drop in, leap out, shiver and shake off (10 damage, never a knockout). The hole freezes over again after a few seconds.
- Beach: a town behind the sand, with beach huts, a promenade, hotels, a big wheel, a helter-skelter, hills and a lighthouse.
- Dogs: new mouths, fangs, eyes, whisker spots, ears, chest and cheek fur, claws and paw pads.
- Air guitar is held properly by every breed. Breakdancers throw their hat away and spin on their heads.

## Chef's kitchen, victory poses and a new soundtrack
- 52 new props across the nine arenas, 13 rebuilt, sizes checked against the dogs. A match shows every kind before repeating one.
- The Kitchen has a full restaurant behind the walls, and a chef who tosses snacks in: sausage (faster), steak (hits harder), bone (takes less damage), 8 seconds each.
- Dogs blink, look around, pant, snarl, wince and grin.
- Ten new victory poses, picked in the Wardrobe.
- New music for every arena that follows the match, and new versions of the remaining sound effects.

## New in this update
- Modes: Rounds, Deathmatch, Dog Catcher, Teams, Fetch, King of the Hill, Hot Potato, Cat Waves (co-op run and gun)
- Breed specials (F): Corgi slide, Shiba blink, Pug snort stun, Golden fetch charge
- Power-ups, arena hazards, killstreaks (Squirrel Strike, the Mailman), new weapons and throwables
- Chat (Enter), emotes (1-4), spectator mode, wardrobe cosmetics, stats and awards
- Settings: graphics quality, key rebinding, colour-blind mode, gore toggle, announcer volume
- Touch controls on phones; smoother movement for joiners; reconnecting friends get their own dog back

## Update: 8 dogs, new arenas and more
- Up to 8 dogs (Match settings), with 4 new breeds: Dachshund, Husky, Bulldog, Poodle, each with a special move
- 4 new arenas: Vet Clinic, Kitchen Chaos, Dog Show, Rooftop Sunset
- Arena editor with share links, Practice mode, Daily challenges with unlockable cosmetics
- Bots have personalities (Rusher, Camper, Bomber, Sharpshooter)
- Damage numbers, hit markers, hurt flash, kill cam, footsteps, crowd reactions
- If the host leaves, a friend takes over hosting and the match carries on
- Sharper textures, bloom, smoke and ember effects, floating particles per arena, automatic graphics quality

## Update: the big one
- Original retro soundtrack (chiptune and 16-bit FM styles) with a woofing party theme on the menu
- New doggy sports commentator
- Hazards for every outdoor-style arena: lawnmower lawn, road with cars, judge's golf cart, pigeon swarms, milk spills
- Golden weapons, breakable crates, kickable balls, weather (rain, fog, sandstorm, blizzard)
- XP and levels, ready-up lobby, spectator links, pings (5, 6, 7), intro fly-through, podium dances, match highlights

## Libraries

The game runs entirely from this repo. `lib/` holds [three.js](https://threejs.org) r160 (3D) and [PeerJS](https://peerjs.com) 1.5.4 (online play), both under the MIT licence.
