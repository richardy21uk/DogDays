# Before DogDays can go on Steam or Epic

The game itself is in good shape. These are the things a web page can't provide.

1. **A desktop build.** Stores sell an installed program, so the game needs wrapping (Electron or similar), with quit, full screen and a window icon.
2. **The relay key.** The key in `game.js` can be read by anyone. A paid release needs a small server that hands out short-lived relay logins, and a relay plan that fits the number of players.
3. **Matchmaking.** Online play uses PeerJS's free public server. A paid release needs its own, or the store's networking.
4. **AI disclosure.** Steam's content survey asks about AI-made content that players see or hear. The voice, art, music and code here all count towards the answer.
5. **Achievements and saves.** Trophies and progress live in the browser. They would need linking to the store's achievements and cloud saves. Epic requires its achievements if another PC store has them.
6. **Crossplay.** Epic requires online games to work across PC stores.
7. **Age rating.** Cartoon blood is on by default, and the loading screen says so. An online game with chat also counts. Epic's portal includes IARC ratings; Steam has its own content survey.
8. **Testing on real machines.** Frame rate on a range of PCs, a Steam Deck, and phones, plus online play between real homes.
9. **Store page.** Capsule art, screenshots, a trailer, system requirements and a support address. `PRIVACY.md` is written for the web version and needs checking for a store.
10. **Licences.** The barks are CC BY 3.0, which allows selling with credit, and the credits are in the game. Chatterbox is MIT, so the tool is fine to sell with. The sample voice (`hostC.wav`) has no record of where it came from: re-record the 293 lines in a voice you have written permission for, or your own, before charging money.
