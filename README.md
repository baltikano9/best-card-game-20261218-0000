[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/baltikano9/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/baltikano9/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Tidebound Duels

A single-player card duel against the Tidekeeper. Four suits (Ember, Wave, Leaf, Stone), 36 cards, energy that grows every round, suit synergies, and a clash that turns the score gap into damage. Plain HTML, CSS and JavaScript: no network, no external assets.

## Run it

```
node serve.ts
```

Open http://localhost:8080. (`game/index.html` also works straight from disk.)

## How to play

- Both duelists start at 20 life. Each round you get energy = min(2 + round, 7) and a hand of 5.
- Click a card (or press 1-5 then Enter) to play it to your board, up to 5 cards. Space ends your turn.
- The Tidekeeper then plays face-up and says what it is aiming for.
- Totals: board power plus bonuses. Pair of a suit +2, three of a suit +5, three different suits +3. Echo adds your best other card's power.
- The higher total deals the difference to the other side (Shield absorbs first). Round 9 ends the match: higher life wins, ties go to the Tidekeeper.
- R restarts from the end screens, M mutes sound.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
