# Mohamed Ballouch — The client

A portfolio that opens in a detective’s office. The visitor is the client: they pick the problem that sounds like theirs, and Mohamed answers and pulls the case that matches. The same work is on a normal page just below.

## The experience

- Eight problems, in a client’s own words, each lead to one of the eight projects.
- Or visitors type the problem in their own words. The page compares those words, in English and French, with a list of clues for each project, then says which words it recognised and pulls that case. A skill from the skills list is confirmed by name. When nothing fits, it says so and offers an email that already holds what they typed.
- He looks at the visitor, turns his head a little and reads along while they type.
- Behind the blinds there is a storm: one soft flash at a time, at least sixteen seconds apart, never while a file is open, someone is typing or reduced motion is on.
- While the answer is spoken, the desk lamp throws a small shadow play about that project on the wall, and its case file lands on the desk.
- Two more questions cover who Mohamed is and how to get in touch.
- English/French and light/dark preferences persist locally. Changing language keeps the open file and the answer.
- The office, the conversation and the file rearrange themselves for desktop, tablet, phone and landscape screens.
- Everything is a real button, so it works by keyboard and screen reader; Escape puts a file away.
- Reduced motion shows each answer at once and keeps the scene still. The game pauses when it is off screen.
- The page below keeps all projects, employers, skills, publications, education and certifications.

The conversation is written by hand, and typed problems are matched by simple word comparison inside the page: nothing a visitor types is sent or stored. There are no AI inference calls, document uploads or fabricated form submissions. Everything is drawn with SVG and CSS; there are no image or 3D dependencies.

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
| `game/the-client.js`         | The conversation, the case file and the camera drift                             |
| `game/listen.js`             | Matches typed words to a case, a skill or a contact card                         |
| `game/office-art.js`         | The office, the desk and the portrait                                            |
| `game/office-shadows.js`     | One shadow play per project                                                      |
| `game/pictures.js`           | The photo clipped to each file                                                   |
| `game/the-client.css`        | Styles for the office and the file                                               |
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

Checks cover the canonical content, interface completeness in both languages, the facts in every case file, typed problems in both languages, one problem, picture and shadow play per project, content escaping, DOI links and local anchors. Browser visual testing is separate from these automated checks.
