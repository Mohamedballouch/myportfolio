# Mohamed Ballouch — Night walk

A portfolio that opens on a rainy street in Casablanca, drawn in pixels. House numbers are years, and every lit window is a project. The same work is on a normal page just below.

## The experience

- The street runs from engineering school to the phone box by the sea: one building per employer, a workshop for independent projects and a lab for research.
- Walk with the arrow keys, by clicking or tapping, with the two arrow buttons, or from the little map. Enter opens what is nearby.
- Press Space, or tap the walker, to jump. Eight tools hang over the street; catching one says which cases used it.
- Each window opens a case file with a small animated scene about that project.
- The hour changes along the way, from dusk to night to sunrise, and the rain stops at the sea. In the dark part of the street there is lightning: one soft flash at a time, at least fifteen seconds apart, never while a case is open and never with reduced motion.
- English/French and light/dark preferences persist locally. The street signs change language too.
- The street scales in whole pixels to the size of the screen. Scrolling up and down still moves the page.
- With reduced motion the walk becomes single steps and nothing else moves. The game pauses when it is off screen.
- The page below keeps all projects, employers, skills, publications, education and certifications.

The street is an interface metaphor. There are no AI inference calls, document uploads or fabricated form submissions. Every pixel is drawn in code on a canvas; there are no image or 3D dependencies.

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
| `game/night-walk.js`         | Walking, the camera, the weather and opening things                              |
| `game/places.js`             | Where every window, door and caption stands                                      |
| `game/tools.js`              | The eight tools to jump for, and the cases that used them                        |
| `game/weather.js`            | Lightning, the dark shapes close to the camera, and how a tool looks             |
| `game/street.js`             | Paints the buildings, lamps and signs                                            |
| `game/backdrop.js`           | Paints the skies, the old town, fog and wet road                                 |
| `game/people.js`             | The walker, the cat, passers-by, taxi and tram                                   |
| `game/scenes.js`             | One small animated scene per project                                             |
| `game/pixel.js`              | Colours, dithering and pixel lettering                                           |
| `game/night-walk.css`        | Styles for captions, map and case files                                          |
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

Checks cover the canonical content, interface completeness in both languages, the facts in every case file, one window and one scene per project, tools that belong to real projects, places that stay on the street, content escaping, DOI links and local anchors. Browser visual testing is separate from these automated checks.
