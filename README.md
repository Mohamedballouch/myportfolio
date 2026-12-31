# Mohamed Ballouch — The Ballouch Files

A portfolio that opens as a small third-person detective game in 3D. The visitor walks a rainy boulevard in Casablanca at night, opens eight cases and answers the phone at sunrise. The same work is on a normal page just below.

## The experience

- The game opens with a flight over the rooftops and down to the street. Any key, press or drag skips it.
- One building per employer, a workshop with five independent projects, a school and a research lab, and a lit window for every project.
- Walk with the keyboard, a thumb stick on touch screens, or press the current goal to be walked there. The case board jumps straight to any case.
- Each case has its own animated object in the window and opens a case file. The rain stops and the sun rises at the sea front, where the phone leads to contact details.
- The case board pins up all eight cases and ties them together by the tools they share. Press a tool to follow its string; a shared tool in an open case leads back to the board.
- The street is lived in: rooms with people behind the windows, a café, an orange juice cart, a passage of lanterns with a fountain, mopeds, taxis and stray cats.
- **The souk** fills the last stretch before the sea: a wall of Beni Ourain and Berber rugs, slippers, tagines, Fes plates, pierced brass lanterns, and mint tea poured from high up. Further up are the spice bowls outside the grocer’s and the guerrab, the water seller, with a hand bell. Moroccan flags fly from the school, one of the offices and the gate.
- **The city gate** ends the boulevard, with horseshoe arches, zellige and green roof tiles. The star over the arch lights one piece for every case opened, and its eight lanterns light one by one as souvenirs are found.
- **Real names**: the corners carry blue enamel plates with real street names (Boulevard Mohammed V, Place des Nations Unies, Passage Tazi, Rue Chaouia), and the shops and buildings are ones the city has or had: the Marché Central, the Hôtel Lincoln, the Cinéma Rialto, the Café de France, the Librairie Farairre. They come from OpenStreetMap and press articles, in plain lettering without logos. They stand closer together than in the city, and the company offices and INPT are not really on this boulevard; the case board says so.
- **Place des Nations Unies**: the walk begins on a square you can cross, with Jean-François Zevaco’s globe (1975) in a sunken garden, the wall of the old medina, and the clock tower, whose four faces show the real time in Casablanca. The globe’s net and the square’s layout are drawn freely; the tower is twenty metres tall, like the real one. Walk into the pigeons and they fly off.
- **Souvenirs**: eight small things to find on the way, from a nouss-nouss to a zellige tile. Each one turns once in front of the camera, with its Arabic name and a line about it, and goes into the bag (B). The bag gives a hint for the missing ones and can walk you there.
- **The screen** is drawn from one shape, the eight-point star of Moroccan tilework: the progress star that is laid piece by piece, the compass, the five tools, the pin and the key prompt.
- **The detective** is modelled in code: a sculpted face with a short beard, a trench coat with straps, buckles and pocket flaps, a striped wool scarf whose loose end flies when running, and a satchel with a brass star for the souvenirs. Feet stay where they are put, and the skirt of the coat is simulated cloth. Left alone, the detective takes notes or straightens the hat.
- **A petit taxi to drive** (T calls it, E gets in and out). Arrow keys or WASD, Space to slide, H for the horn; on a phone, the stick drives and the run button becomes the horn. It keeps to the road, bounces off walls, throws up spray and lights the wet street with its headlights. Other cars wait for it or go round it, and trips from the case board drop the visitor off beside it.
- **Ask the city** (/): type a question and the camera rises over the roofs, columns of light stand on the doors that hold an answer, and the sentences are quoted with the matching words marked. It is a small BM25 search over `content.js`, in both languages at once, running in the page. No AI model is involved, and it says so when nothing matches.
- **Take the tram** (R, the title screen, or the T1 stop near the start): a seat by a wet window for the whole boulevard, about 75 seconds. It stops at the school, the four employers and the lab, in the order they happened, says what I did there, and points out the eight projects as their windows go by. Get off at any stop to open that door, pick a stop on the line, or ride to the sunrise. With reduced motion, the street changes from stop to stop without rolling.
- **Penalties at sunrise** (G, the goal on the sea front, the end of the tram line, or the lab’s file): ten shots at a goal in front of the mosque, against a keeper who starts out knowing nothing. The keeper is a small reinforcement learning model in `game/keeper.js`: it sees the last two shots, chooses where to dive before the ball is struck, and is rewarded for a save. “Read the keeper’s mind” shows what it expects for each of the six corners. Against random shots it saves about 1 in 6, the same as guessing; a habit is what it learns. Mouse, touch, or the arrow keys and Enter.
- **Passengers**: six people wave the taxi down, each with a question a recruiter might ask. Drive them to the gold star at the right door and the answer appears there, taken from `content.js`. After the sixth ride there are fireworks over the sea. “Take me there” does the driving for anyone who would rather not.
- **Torch** (F) lights the rain and shows chalk arrows on the ground. They lead to the next case, and end in a ring with its number.
- **Machine view** (V) redraws the street as points, by distance from the detective, and puts a box and a name on what is in sight. The names come from the scene itself. No AI model is running, and the screen says so.
- **Doors** of the four jobs, the school and the lab stand ajar when you come near and open when you look inside. Behind each is a room about the work done there.
- **Music** is played live by the page once sound is on: bass, brushes and an oud. It is muffled in the street, clear when a door is open, and changes key at sunrise.
- **Objects** in the windows come out when their case is opened. Drag, use the left and right arrows, or press T to turn them over: the label on the back lists the tools from `content.js`.
- **Postcard** (P) turns the current view into a picture to save. It is drawn on the visitor’s own device and sent nowhere.
- The Hassan II Mosque stands across the water, built in metres from its real measurements and outlines: a hall of 200 by 100, a minaret of 210 with one corner to the front, the arcaded forecourt and the school. At night it is floodlit, the sea gives the light back and the green laser shines. The minaret closes the view down the whole boulevard
- A telescope on the sea wall flies the visitor over to it. Four stops, one fact at each, at sunrise or at night: the whole of it, the minaret, the roof sliding open, the green light. Drag or arrow keys to move around it; the camera never enters a wall
- The boulevard ends at the coast: a tram that stops for the visitor, gulls that fly off, and lightning far out at sea. The lightning is one soft flash at least fifteen seconds apart, never while a case is open, and off with reduced motion.
- English/French and light/dark preferences persist locally. The lettering on the windows changes language too.
- The city loads after the page is readable; a still picture and the opening text stay up until it is ready.
- The picture gets simpler by itself when a device struggles, and the game pauses when it is off screen.
- A device that cannot show 3D keeps the opening text and a pointer to the page below.
- Reduced motion removes the opening flight, camera sway, cuts, transitions and lightning.
- The page below keeps all projects, employers, skills, publications, education and certifications.

The city is an interface metaphor. There are no AI inference calls, document uploads or fabricated form submissions. The only runtime dependency is [three.js](https://threejs.org) (MIT); every building, person and texture is made in code, without model files.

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
| `game/city.js`               | The game: walking, camera, light, screen elements, opening cases                 |
| `game/city-world.js`         | The boulevard, its houses, signs, windows and props                              |
| `game/city-mosque.js`        | The Hassan II Mosque, its light, and the four stops of the telescope             |
| `game/city-coast.js`         | The tram, gulls, lightning, steam and the strings of bulbs                       |
| `game/city-things.js`        | The eight objects in the windows, front and back, and how each one moves         |
| `game/city-life.js`          | The lantern passage, the blue steps, the juice cart, mopeds, café guests         |
| `game/city-gate.js`          | The old city gate with its star and lanterns, and the flags                      |
| `game/city-souk.js`          | The souk, the spice stall, the tea table and the water seller                    |
| `game/city-plates.js`        | The enamel street plates and the names carved over the doors                     |
| `game/city-goods.js`         | Tagine, teapot, glasses, slippers, spices, lantern and tile, as lists of parts   |
| `game/city-finds.js`         | The eight souvenirs: waiting, picked up, put away                                |
| `game/star.js`               | The eight-point star, shared by the screen and the gate                          |
| `game/icons.js`              | Drawings for the tools and the souvenirs                                         |
| `game/city-offices.js`       | The doors that open, and the six rooms behind them                               |
| `game/city-parts.js`         | Shapes, materials and joining, shared by the objects and the rooms               |
| `game/city-rooms.js`         | The rooms behind the windows, and the lights of the town further off             |
| `game/city-hero.js`          | The detective: body, face, coat, and how they walk                               |
| `game/city-sculpt.js`        | Clay: soft shapes that melt together, a skin around them, knees and elbows       |
| `game/city-torch.js`         | The torch beam, and the chalk that only shows inside it                          |
| `game/city-people.js`        | The cat, passers-by and the people at the café                                   |
| `game/city-car.js`           | Cars and taxis, with rain on the paint                                           |
| `game/city-drive.js`         | The taxi you can drive: handling, walls, lights, spray, who sits inside          |
| `game/city-goal.js`          | The goal, the net, the ball and the keeper’s dives                               |
| `game/city-square.js`        | Place des Nations Unies: globe, clock tower, medina wall, pigeons                |
| `game/keeper.js`             | How the keeper learns: values, choice of dive, update after every shot           |
| `game/city-tram.js`          | The tram ride: the car from the inside, its passengers, stops and timetable      |
| `game/city-fares.js`         | The passengers and where they want to go, and the fireworks at the end           |
| `game/search.js`             | The search: which sentences and doors answer a question, best first              |
| `game/city-beacons.js`       | The columns of light over those doors                                            |
| `game/city-sky.js`           | Sky, sea, rain, wet ground, mist and the film look                               |
| `game/city-lens.js`          | Contact shadows, focus and the points of the machine view                        |
| `game/city-probes.js`        | Pictures of the street, used for reflections                                     |
| `game/city-kit.js`           | Painted textures, lettering and the batcher that keeps draw calls low            |
| `game/city-paths.js`         | Finds the way along the boulevard; plain JavaScript, tested                      |
| `game/sight.js`              | The boxes and names of the machine view                                          |
| `game/postcard.js`           | Draws the postcard                                                               |
| `game/board.js`              | The case board: finds the shared tools in `content.js` and draws the strings     |
| `game/places.js`             | Order of the cases and the stretches of the street                               |
| `game/pictures.js`           | The photo clipped to each file                                                   |
| `game/city-night.jpg`        | A still of the opening shot, shown while the city loads                          |
| `game/city.css`              | Styles for the title, compass, tools, bag and files                               |
| `game/copy.js`               | Everything else the game says, in both languages                                 |
| `game/cards.js`              | Case files, jobs and contact cards, built from `content.js`                      |
| `game/stage.js`              | Loads the game, pauses it off screen, passes it the keyboard and the language    |
| `game/stage.css`             | Colours and typefaces for the whole page, and the layout of the opening          |
| `game/music.js`              | The band in the street: two keys, a bass line, and an oud that makes up its tunes |
| `game/sound.js`              | Small synthesised sounds; silent until the visitor turns sound on                |
| `script.js`, `views.js`      | Page content, filters, dialogs and preferences                                   |
| `index.html`, `styles.css`   | Page structure and layout                                                        |
| `tests/`                     | Content, localization, game data and link checks                                 |

Professional content comes from the supplied CV (updated April 2026) and the original portfolio. Maintain translated records in `content.js`; the game and the page cards use those same records.

The supplied sources link projects to the GitHub profile. Actions are explicitly labeled **GitHub profile** rather than inventing project-specific repositories or live demos. Enterprise work does not expose client code. The original CV, personal phone number and neighborhood are not committed. Paper and certification titles retain their official wording. Keep the PhD qualification as **Candidate** until completion is confirmed.

## GitHub workflow

`Validate portfolio` runs tests and builds every pushed branch and pull request, then uploads `dist/` as `portfolio-static-site`. Pushing a branch does not publish the live portfolio.

To publish after review:

1. Set **Settings → Pages → Source** to **GitHub Actions**. Do this first: with **Deploy from a branch**, GitHub publishes the unbuilt files as soon as `main` changes, and the 3D city cannot load from those.
2. Merge the redesign into `main`.
3. Run **Publish portfolio to GitHub Pages** from Actions on `main`.

The publishing workflow is manual and restricted to `main`. Custom-domain DNS settings remain separate.

## Validation

Checks cover the canonical content, interface completeness in both languages, the facts in every case file, a picture and a place in the order for every project, the links on the case board, the names in the machine view, an object in the window for every project, a room behind every job's door, a street plate for every stretch of the walk, the keys of the music, the detective’s shape, stride and coat, how the taxi drives, the answers its passengers get, what the search finds, what is said at every tram stop, that the keeper learns habits and patterns and does no better than guessing against random shots, route finding, content escaping, DOI links and local anchors. Browser visual testing is separate from these automated checks.
