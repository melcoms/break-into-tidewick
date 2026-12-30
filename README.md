# Break into Tidewick

A game about website security, where you break in first and repair things after.

**[tidewick.melcom.dev](https://tidewick.melcom.dev/)**

Tidewick Furniture is about to open an online shop, and it's full of holes. The owner has given you a letter that says you may break in. There are five jobs. In each one you find a way in, and then you open the code behind it and close the hole. At the end you get a report with your name on it, like the one a real tester hands over.

It's the sequel to [Spot the Phish](https://github.com/melcoms/spot-the-phish), and set in the same world.

## The shop is real enough

The jobs aren't quizzes with one right answer. There's a small web server with a real SQLite database, and it runs in your browser. An injected query really runs. A script in a delivery note really runs on Marta's screen. So any attack that would work, works, and not only the one in the hints.

Repairs are tested the same way. The shop is started again with your version of the file, and then:

1. your own attack is replayed,
2. a few other attackers have a go,
3. ordinary customers do what they came for.

The first two have to fail and the last has to work. Switching the page off doesn't count.

## How it's walled off

Players type code and smuggle scripts into pages, so both run where they can't do anything:

| What                          | Where it runs     | What it can reach                                 |
| ----------------------------- | ----------------- | ------------------------------------------------- |
| The shop, and repairs to it   | A worker          | No network, and stopped if it takes too long      |
| The shop's pages, and attacks | A sandboxed frame | No network, no storage, and nothing from the game |
| The game                      | The page          | Its own files                                     |

`public/_headers` enforces the network part. There's no server behind any of this, so there's nothing to attack for real. Your progress stays in your browser.

## Points

|                     | Points | Costs                                 |
| ------------------- | ------ | ------------------------------------- |
| Getting in          | 10     | 2 for each hint                       |
| Closing the hole    | 10     | 2 for each repair that didn't hold    |
| Ignoring the letter |        | 10, once. Permission is the whole job |

Each half of a job is worth at least 4 points.

## Adding a job

Each job has a folder in `src/jobs` with a broken version of one of the shop's files, a few repairs to choose from, and an `index.ts` that describes the rest: the story, the hints, how to tell that somebody got in, and who comes to try the repair. The safe version of the file is in `src/shop/pages`.

The tests go through every job. They check that the broken file lets every known attack in, that the safe one keeps them all out, and that exactly one of the offered repairs works.

## Where things are

| Path        | What's in it                                                  |
| ----------- | ------------------------------------------------------------- |
| `src/shop`  | The pretend shop: its server, database and pages              |
| `src/jobs`  | The five jobs                                                 |
| `src/bench` | Runs a shop for the player, and tests repairs, in a worker    |
| `src/game`  | Points, progress and what the letter covers                   |
| `src/ui`    | The pretend browser, the code editor, the desk and the report |

## Run it

```sh
npm install
npm run build
npx wrangler dev
```

`npm test` plays the whole game. `npm run deploy` tests it, builds it and puts it on Cloudflare.

## Credits

The database is [SQLite](https://sqlite.org/), compiled for the browser by [sql.js](https://github.com/sql-js/sql.js) (MIT). The typefaces are [Young Serif](https://github.com/noirblancrouge/YoungSerif), [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), under the SIL Open Font License in `public/fonts/OFL.txt`.
