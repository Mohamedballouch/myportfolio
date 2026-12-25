# Mohamed Ballouch — Ballouch OS

A portfolio inside a vintage personal computer. The CRT desktop, project disks, keyboard and boot sequence connect to Mohamed’s real enterprise work, projects and research.

## The experience

- A few seconds after the page opens, the cursor blinking at the end of the greeting falls out of the screen and disappears under the keyboard. Getting it back is a game, **Hands Off** (**Bas les pattes** in French).
- Three featured floppy disks animate into the drive and open a project window. The fourth one is the game.
- The Work directory contains all eight projects, with four entries per page. Overview and Toolkit views lead to complete case studies.
- Desktop apps and physical keyboard keys open Work, About, Research and Contact.
- The Terminal app is a small read-only shell over the portfolio's content: `ls`, `cd`, `cat`, `open`, `lang`, `theme`, `history`, `reboot`, with tab completion and arrow-key history. `ask <question>` (or just typing a question) answers by quoting lines from those files with their source, and says so when it finds nothing.
- The learning lab is a toy factory with solar panels and a battery. An agent learns by trial and error when to run the machine and when to charge, while its schedule, hourly bill and learning curve update. The research window, the research section and the terminal (`train`) lead to it.
- The on-screen keyboard is live: keys light as you type in the terminal, clicking them types, and French switches the layout to AZERTY.
- Reboot replays a short, skippable sequence. The desktop is immediately usable on first visit.
- Expand screen provides a larger reading surface; narrow screens reflow the desktop and disk collection.
- English/French and light/dark preferences persist locally. Language changes preserve the selected project, tab and directory page.
- Reduced motion bypasses disk and boot animations. Navigation cancels pending animation callbacks; boot controls and case-study dialogs preserve keyboard focus.
- The page below the computer retains all projects, employers, skills, publications, education and certifications. Contact uses real email, LinkedIn and GitHub links.

The computer is an interface metaphor. There are no AI inference calls, document uploads, or fabricated form submissions. Its interface uses HTML/CSS and finite browser animations; no 3D runtime is shipped.

Three things on it are real, at toy scale. `ask` is keyword search (BM25) over the files listed by `ls`; it writes no sentence of its own, so every line it shows can be read with `cat`. The lab runs tabular Q-learning in the visitor's browser on a 24-hour plant defined in `microgrid.js`, and compares the result with a fixed 9-to-5 shift and with the exact optimum found by planning. It illustrates the idea behind the reinforcement-learning papers; it is not their model, their method or their results, and the window says so. The third is the cursor in the game below.

## Hands Off

The keyboard under the screen is the board, Enter is home, and the space bar is the only control. The cursor wanders under the keys. The player cannot steer it, only say yes.

- **Lesson.** It follows the arrows it already has, or tries the way it has tried least. A yes counts for the move just made and, more faintly, for the three before it.
- **Night.** It goes over its day. Every yes becomes an arrow that spreads backwards along the keys it remembers, a little weaker at each step. A yes it expected and did not get fades by half.
- **Hands off.** It walks alone from each flag. If it reaches Enter, the board is won. Otherwise the screen says what went wrong, in one sentence.

There are four boards with five yeses each. The second is longer, the third starts from two flags, and on the fourth coffee lands on the way it has just learned. A complete game takes about two minutes, and three yeses can be enough.

The cursor really is a small reinforcement learner: tabular, with a memory of the moves it has made and one reward, the player's yes. It is never told where home is, and everything it knows comes from the player; only its wandering is random. It shares a family of methods with two of the papers, not a model or a result.

With reduced motion the game starts step by step: → moves the cursor one key, every move is told in words, and there is no hurry to say yes. Anyone can choose that pace from the title or the pause screen. P or Escape pauses. Sound is synthesised and off until asked for. The best result is kept in the visitor's browser only.

To add a board, draw it in `BOARDS` in `hands-off.js` (`#` is coffee, digits are flags) and add its line to `boards` and `passed.lines` in `hands-off-copy.js`, in both languages. The tests play hundreds of simulated games: they check that a player who says yes only at Enter usually wins and that mashing the button never does, so a new board that breaks the balance will show.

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

| File                                          | Purpose                                                                          |
| --------------------------------------------- | -------------------------------------------------------------------------------- |
| `content.js`                                  | Canonical bilingual projects, experience, skills, education and publication URLs |
| `translations.js`                             | General portfolio interface copy                                                 |
| `computer-copy.js`                            | Bilingual desktop labels and featured disk text                                  |
| `computer-views.js`                           | Desktop windows and the directory, using the canonical content                   |
| `computer-state.js`                           | Navigation, pagination and cancellation of outdated animation completions        |
| `computer.js`                                 | Disk insertion, boot, focus, localization, keyboard and lifecycle cleanup        |
| `files.js`                                    | The read-only disk: canonical content laid out as files, in both languages       |
| `ask.js`                                      | Search that quotes file lines with their source, and abstains without evidence   |
| `terminal.js`                                 | Shell commands, friendly file lookup and tab completion, with effects as data    |
| `terminal-copy.js`                            | Everything the terminal says, in both languages                                  |
| `terminal-ui.js`                              | The terminal window: log, typing, history, clickable lines                       |
| `microgrid.js`                                | The toy plant, the exact planner and the Q-learner (pure, seeded)                |
| `lab-state.js`                                | One training run: its steps, learning curve and the facts captions rely on       |
| `lab.js`                                      | The lab window: animation, day chart, figures and hour-by-hour read-out          |
| `script.js`                                   | Page content, filters, dialogs and preferences                                   |
| `hands-off.js`                                | The game's rules and its learner (pure, seeded)                                  |
| `hands-off-copy.js`                           | Everything the game says, in both languages                                      |
| `hands-off-ui.js`                             | The game on the CRT and the keyboard: scenes, timing, controls                   |
| `hands-off-sound.js`                          | Optional synthesised sounds                                                      |
| `cursor-escape.js`                            | The cursor falling out of the greeting, and what moves under the keys afterwards |
| `cursor-flight.js`                            | The cursor flying between the screen and the keyboard                            |
| `keyboard.js`                                 | QWERTY and AZERTY key rows, shared by the desktop and the game                   |
| `views.js`                                    | Escaped project-card and case-study rendering                                    |
| `index.html`                                  | Page structure and computer controls                                             |
| `styles.css`, `computer.css`, `hands-off.css` | Responsive portfolio, computer and game styling                                  |
| `tests/portfolio.test.mjs`                    | Content, localization, navigation, cancellation and link checks                  |

Professional content comes from the supplied CV (updated April 2026) and the original portfolio. Maintain translated records in `content.js`; the desktop directory, the page cards, the terminal's files and `ask` all use those same records, so a new project or employer appears everywhere at once. The three featured disk IDs are listed in `computer-views.js`.

To add a terminal command, handle it in `run` in `terminal.js` and add its row to `help` in `terminal-copy.js` in both languages. Words visitors use for a whole category ("study", "hire") are the `HINTS` in `files.js`. The lab's plant (sun, prices, loads, battery) is `createPlant` in `microgrid.js`; changing it changes the bills that the tests derive by hand, so update those with it. Lab captions about what the agent learned are generated only when the learned schedule shows it.

The supplied sources link projects to the GitHub profile. Actions are explicitly labeled **GitHub profile** rather than inventing project-specific repositories or live demos. Enterprise work does not expose client code. The original CV, personal phone number and neighborhood are not committed. Paper and certification titles retain their official wording. Keep the PhD qualification as **Candidate** until completion is confirmed.

## GitHub workflow

`Validate portfolio` runs tests and builds every pushed branch and pull request, then uploads `dist/` as `portfolio-static-site`. Pushing a branch does not publish the live portfolio.

To publish after review:

1. Merge the redesign into `main`.
2. Set **Settings → Pages → Source** to **GitHub Actions**.
3. Run **Publish portfolio to GitHub Pages** from Actions on `main`.

The publishing workflow is manual and restricted to `main`. Custom-domain DNS settings remain separate.

## Validation

Checks cover all eight project IDs in the directory, bilingual interface completeness, full case-study rendering, content escaping, DOI links, local anchors, pagination bounds, stale animation cancellation, and preservation of desktop state across localization.

They also cover the terminal (every command, file lookup, completion, read-only refusals, both languages), search (expected sources for English and French questions, verbatim quotes, no answer without evidence) and the lab (the plant's rules, hand-derived bills, the exact planner against a hand-solved case, training that ends within 6% of the optimum, and a run that is the same whether stepped or skipped). Browser visual testing is separate from these automated checks.
