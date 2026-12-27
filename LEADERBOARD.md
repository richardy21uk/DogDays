# Switching on the worldwide leaderboard

The friends leaderboard works on its own. The worldwide one needs somewhere to keep scores: a free Firebase project.

1. Go to https://console.firebase.google.com and create a project. You can skip Google Analytics.
2. **Authentication** > Get started > Sign-in method > turn on **Anonymous**. Players never see a login.
3. **Realtime Database** > Create database > pick a location > start in **locked mode**.
4. On its **Rules** tab, replace everything with the contents of `leaderboard-rules.json`, then Publish.
5. Copy the database address from the top of the **Data** tab. It looks like `https://something.firebaseio.com` or `https://something.firebasedatabase.app` (no slash on the end).
6. Project settings (the cog) > General > **Web API key**. If there isn't one, add a Web app first.
7. In `src/js/online/leaderboards.js`, find `const WORLD = { url: '', key: '' }`, fill in both and run `node build.mjs`. Or send both to Claude.

The worldwide board then shows Today's run, best Cat Waves score, wins, knockouts and level.

Both values are meant to be public: the rules are what protect the scores. Each browser can only change its own line, and the numbers have to add up. Because matches are run by players' own computers, a determined cheat could still send made-up scores within those limits.
