# Getting DogDays on Steam or Epic

## Done
- **Windows version:** built and tested on Linux with the same code. **It hasn't been run on Windows yet.**
- **Steam achievements, cloud saves and upload files:** ready for an app ID. Nothing can be tested with Steam itself until there is one.
- **Store pictures, screenshots, page text and survey answers:** in the store kit and `store/STORE-PAGE.md`.
- **Crossplay:** web, Steam and Epic players would all be on the same network.

## Must be sorted before selling it
1. **Run the Windows version** on a few PCs: starts, sound, controller, full screen, Alt+Tab, an online game, quit, save still there. Write down the frame rate on the weakest one, then correct the system requirements.
2. **The announcer's voice.** Nobody knows where the sample (`hostC.wav`) came from. Record the 293 lines again in your own voice, or one you have written permission for.
3. **The relay key.** Anyone can read it in `game.js` and use up the allowance. A game with real numbers of players needs a small server that hands out short-lived keys, and a plan big enough for them.
4. **The meeting-point server.** Online games start through PeerJS's free public server, which comes with no promises. Run your own (it's open source and small).
5. **The name.** Other games on Steam have similar names, such as "One Dog's Days" and "Dogs Day". Search the trade mark registers (UK IPO, EUIPO, USPTO) before paying for anything.
6. **Free on the web, paid on Steam?** Decide what the web version becomes: free as it is, a demo, or taken down.
7. **A playtest** with real people in real homes. See `PLAYTEST.md`.

## Steam, in order
1. Join Steamworks, pass the identity and tax checks, and pay the $100 fee for the game. You'll get an app ID.
2. Put the ID in `desktop/app/store.json` and in the two files in `desktop/steam/`, then build.
3. Fill in the store page from `store/STORE-PAGE.md` and the pictures. Make a trailer too.
4. Answer the content survey, including the part on AI.
5. Add the 21 achievements and switch on Auto-Cloud. The steps are in `desktop/README.md`.
6. Send the store page for review. Allow about a week. It has to be up as **Coming soon** for at least two weeks.
7. Upload the build, test it through Steam with a friend on another PC, then send it for review.
8. Release.

## Epic, in order
1. Sign up on the Epic Developer Portal and pay the $100 fee.
2. Fill in the page. The portal gives you the age ratings for free.
3. **Achievements still need building.** Epic requires them if the game has them on another PC store, and they need Epic's Online Services SDK in the game.
4. Upload the same Windows folder, with `steamAppId` at `0`.

**Do Steam first.** It needs no more building work, and Epic does.

## Worth doing
- **Code signing.** Without it, Windows warns people who download the game directly. Steam installs don't normally show that.
- **Steam Deck.** Not tried. Text size and controller menus are the things to check.
