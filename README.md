# Mohamed Ballouch — Lights out

A portfolio that opens in a dark room. The power is out, eight projects are somewhere in the room, and the visitor has a torch. The same work is on a normal page just below.

## The experience

- Each of the eight projects is an object in the room, such as a set of service bells, a chart with a magnifying glass or a film projector.
- The torch follows the pointer, a finger or the keyboard focus. Until someone takes it, it wanders from object to object.
- The torch throws real shadows: each object’s shadow grows and slides away from the light, further for the things that stand out more. Dust drifts through the beam, and the fuse box spits a spark now and then.
- The UV lamp turns the light violet and shows what is written in invisible ink: the tools used on each project, and the cat’s paw prints.
- Picking something up opens its case file. The fuse box also offers to put the power back on, and finding all eight does it automatically.
- A light switch shows the whole room at once, for anyone who would rather not search.
- English/French and light/dark preferences persist locally. Changing language keeps what was found and the open card.
- The room rearranges itself for wide, medium and tall screens. On touch screens the page scrolls from the bar and the strip below the room.
- Reduced motion keeps the torch still until it is moved, and stops the dust and the sparks. The game pauses when it is off screen.
- The page below keeps all projects, employers, skills, publications, education and certifications.

The room is an interface metaphor. There are no AI inference calls, document uploads or fabricated form submissions. Everything is drawn with SVG, CSS and one canvas for the torch and the dust; there are no image or 3D dependencies.

## Develop

Use Node.js 22.12+ and npm:

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview
```

Vite generates the production site in `dist/`. Relative asset URLs support both the custom domain and a GitHub Pages repository subpath. `public/CNAME` preserves the existing custom domain in the build.

## Maintain the portfolio

| File                         | Purpose                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `content.js`                 | Canonical bilingual projects, experience, skills, education and publication URLs |
| `translations.js`            | Page copy in English and French, including the game’s title and opening line     |
| `game/lights-out.js`         | The light, its shadows, both lamps, picking things up and the counter            |
| `game/air.js`                | The torch in the hand, its beam, the dust and the sparks                         |
| `game/room-art.js`           | The objects, the cat and the room, with their places in each layout              |
| `game/lights-out.css`        | Styles for the room and its cards                                                |
| `game/copy.js`               | Everything else the game says, in both languages                                 |
| `game/cards.js`              | Case files, jobs and contact cards, built from `content.js`                      |
| `game/stage.js`              | Loads the game, pauses it off screen, passes it the keyboard and the language    |
| `game/stage.css`             | Colours and typefaces for the whole page, and the layout of the opening          |
| `game/sound.js`              | Small synthesised sounds; silent until the visitor turns sound on                |
| `script.js`, `views.js`      | Page content, filters, dialogs and preferences                                   |
| `index.html`, `styles.css`   | Page structure and layout                                                        |
| `tests/`                     | Content, localization, game data and link checks                                 |

Professional content comes from the supplied CV (updated April 2026) and the original portfolio. Maintain translated records in `content.js`; the game and the page cards use those same records.

The supplied sources link projects to the GitHub profile. Actions are explicitly labeled **GitHub profile** rather than inventing project-specific repositories or live demos. Enterprise work does not expose client code. The original CV, personal phone number and neighborhood are not committed. Paper and certification titles retain their official wording. Keep the PhD qualification as **Candidate** until completion is confirmed.

## GitHub workflow

`Validate portfolio` runs tests and builds every pushed branch and pull request, then uploads `dist/` as `portfolio-static-site`. Pushing a branch does not publish the live portfolio.

To publish after review:

1. Set **Settings → Pages → Source** to **GitHub Actions**. Do this first: with **Deploy from a branch**, GitHub publishes the unbuilt files as soon as `main` changes.
2. Merge the redesign into `main`.
3. Run **Publish portfolio to GitHub Pages** from Actions on `main`.

The publishing workflow is manual and restricted to `main`. Custom-domain DNS settings remain separate.

## Validation

Checks cover the canonical content, interface completeness in both languages, the facts in every case file, one object per project in every room layout, content escaping, DOI links and local anchors. Browser visual testing is separate from these automated checks.
