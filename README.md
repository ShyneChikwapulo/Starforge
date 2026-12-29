# Starforge

[![CI](https://github.com/ShyneChikwapulo/Starforge/actions/workflows/ci.yml/badge.svg)](https://github.com/ShyneChikwapulo/Starforge/actions/workflows/ci.yml)

<p align="center">
  <a href="https://github.com/ShyneChikwapulo/starforge-template"><img src="https://raw.githubusercontent.com/ShyneChikwapulo/starforge-template/starforge-assets/hero.svg" alt="An animated neon HUD profile card built from GitHub activity: a name in a jagged display font, languages, headline numbers, a streak and an animated samurai in front of slowly turning rings" width="100%" /></a>
</p>

Turn your real GitHub data into 3D visualisations for your profile README, with no third-party servers: a scheduled GitHub Action draws them from your own activity, and they keep themselves up to date.

**New here? [Use the template](https://github.com/new?template_name=starforge-template&template_owner=ShyneChikwapulo)** to get a finished, animated profile like the one above in
about five minutes, with nothing to edit by hand.

Starforge reads your public GitHub data, builds a deterministic 3D scene from it, and renders a
looping animation that a scheduled GitHub Action keeps up to date. The same scene also runs in an
interactive viewer, where you can orbit, zoom and hover to read the data behind every dot.

## Gallery

Four presets, each a different way of looking at the same data. Pick one with a single line of
config. Click an image to jump to its documentation, or open it in 3D.

<table>
  <tr>
    <td align="center" width="50%">
      <a href="#galaxy"><img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/galaxy.webp" alt="An animated galaxy: spiral arms for languages, bright stars for repositories, and a ring of daily activity" width="400" /></a>
      <br />
      <b><a href="#galaxy">Galaxy</a></b> · <a href="https://shynechikwapulo.github.io/Starforge/?preset=galaxy">explore in 3D</a>
      <br />
      Languages as spiral arms, repositories as stars, one ring dot per day
    </td>
    <td align="center" width="50%">
      <a href="#tunnel"><img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tunnel.webp" alt="An animated tunnel: language stripes on the wall, repository nodes along its length, and a spiral of daily dots" width="400" /></a>
      <br />
      <b><a href="#tunnel">Tunnel</a></b> · <a href="https://shynechikwapulo.github.io/Starforge/?preset=tunnel">explore in 3D</a>
      <br />
      Time as depth, the year as a spiral, languages as stripes
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="#tree"><img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tree.webp" alt="An animated solid tree whose glowing leaves are contributions, with a ring of branches for each month and glowing roots for repositories" width="400" /></a>
      <br />
      <b><a href="#tree">Tree</a></b> · <a href="https://shynechikwapulo.github.io/Starforge/?preset=tree">explore in 3D</a>
      <br />
      A solid tree that grows through your year, one leaf per contribution
    </td>
    <td align="center">
      <a href="#atom"><img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/atom.webp" alt="An animated atom: balls wearing programming language logos orbit three rings around a point-cloud kitten" width="400" /></a>
      <br />
      <b><a href="#atom">Atom</a></b> · <a href="https://shynechikwapulo.github.io/Starforge/?preset=atom">explore in 3D</a>
      <br />
      Language logo balls orbiting a point-cloud kitten of your year
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <a href="#info-cards"><img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/graph-card.svg" alt="An isometric bar graph of a year of GitHub activity: one bar for every day, taller and brighter on busier days, with month and weekday names, a height ruler and a flag on the busiest day" width="640" /></a>
      <br />
      <b><a href="#info-cards">Contribution graph</a></b>
      <br />
      Your year as an isometric skyline that grows once when it loads, then stands still
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <a href="#profile-card"><img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/card.svg" alt="A neon HUD profile card: languages, stars, commits, pull requests, merge rate and streak" width="640" /></a>
      <br />
      <b><a href="#profile-card">Profile card</a></b>
      <br />
      A neon HUD card with your headline numbers, to sit beside any of the presets
    </td>
  </tr>
</table>

These previews are rendered from built-in sample data, so you can reproduce them without a token
(see [Development](#development)). Yours will show your own languages, repositories and year.

## How it works

1. **Collect.** Starforge reads three things from the GitHub API: your contribution calendar for
   the last 12 months, your public repositories (up to 500, the most starred first), and the languages
   you use, weighted by share of code.
2. **Build.** A preset turns that data into a 3D scene. Every dot that carries data is tied to a
   real thing: a day, a repository or a contribution. Everything else is decoration, and each
   preset below says which is which.
3. **Render.** The scene is rendered to a looping animation (animated WebP by default) and a
   caption strip that spells out what the picture means. The same scene runs in real time in the
   [interactive viewer](#explore-in-3d).

Everything is deterministic: the same data, preset and seed always produce the same picture.

## Quick start

### Use the template

The fastest way is the [starforge-template](https://github.com/ShyneChikwapulo/starforge-template) repository: a complete profile README
(the hero, the atom preset, four info cards and a footer) with the workflow already set up.

1. [Create a repository from the template](https://github.com/new?template_name=starforge-template&template_owner=ShyneChikwapulo). Name it **exactly your GitHub username** and
   make it public: that name is what makes GitHub show its README on your profile.
2. Open the **Actions** tab, choose **Starforge** and click **Run workflow**. The first run takes a
   few minutes, and fills in your username and image links for you.

The template's [`SETUP.md`](https://github.com/ShyneChikwapulo/starforge-template/blob/main/SETUP.md) covers private contributions, other
presets and your own character.

For a calmer look there is also
[starforge-glass-template](https://github.com/ShyneChikwapulo/starforge-glass-template): green
frosted glass in light and dark, an identity card with your portrait or initials, and a quote that
changes daily. [Create a repository from it](https://github.com/new?template_name=starforge-glass-template&template_owner=ShyneChikwapulo)
and follow the same two steps.

### Or set it up yourself

1. In your profile repository (`<you>/<you>`), add `starforge.config.json`. Pick any preset from
   the [gallery](#gallery):

   ```json
   { "username": "your-github-login", "preset": "atom" }
   ```

2. Add `.github/workflows/starforge.yml` (see [`examples/workflows/starforge.yml`](examples/workflows/starforge.yml)).

3. Run the workflow once from the **Actions** tab, then add this to your profile `README.md`. The
   image is named after the preset, so the `atom` preset writes `atom.webp`:

   ```html
   <p align="center">
     <img
       src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/atom.webp"
       alt="Animated atom built from my GitHub activity. Each ball is a language I use, and the point-cloud kitten at the centre is the last year of my activity."
       width="480"
     />
   </p>
   ```

## Presets

Choose one with `"preset"` in `starforge.config.json`. The interactive viewer has a switch between
all of them and morphs one into another (`?preset=tunnel` opens it directly).

| Preset   | Default size | Best for                                                           |
| -------- | ------------ | ------------------------------------------------------------------ |
| `galaxy` | 800 × 400    | An at-a-glance overview of languages, repositories and the year    |
| `tunnel` | 800 × 400    | Seeing how your activity and projects unfold over time             |
| `tree`   | 720 × 720    | A friendly picture of the year, with a leaf for every contribution |
| `atom`   | 720 × 720    | Showing off the languages you use, with their logos                |

### Galaxy

<p align="center">
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/galaxy.webp" alt="An animated galaxy built from sample GitHub activity" width="480" />
  <br />
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/galaxy-legend.svg" alt="Legend for the galaxy: spiral arms are languages, stars are repositories, ring dots are days" width="480" />
</p>

```json
{ "username": "your-github-login", "preset": "galaxy" }
```

| Element                | Data it encodes                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| Spiral arms            | Your top six languages. Colour is the language colour; density is the square root of its share of code |
| Bright stars on arms   | Your public repositories. Size is stars (log scale); older repositories sit closer to the core         |
| Ring points            | One per day of the last year. Height and brightness follow that day's contributions                    |
| Shimmer and slow orbit | Decoration only; they carry no data                                                                    |

### Tunnel

<p align="center">
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tunnel.webp" alt="An animated tunnel built from sample GitHub activity" width="480" />
  <br />
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tunnel-legend.svg" alt="Legend for the tunnel: stripes are languages, nodes are repositories, spiral dots are days" width="480" />
</p>

```json
{ "username": "your-github-login", "preset": "tunnel" }
```

| Element                | Data it encodes                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| Depth along the tunnel | Time: the oldest day at the far end, the newest at the near end                                                |
| Spiral of dots         | One per day of the last year. A dot pointing inward means a busier day                                         |
| Stripes on the wall    | Your top six languages. A stripe's width is the square root of its share of your code                          |
| Bright nodes           | Your public repositories, ordered by age along the tunnel, sized by stars, coloured by language (forks dimmer) |
| Shimmer                | Decoration only                                                                                                |

### Tree

<p align="center">
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tree.webp" alt="An animated solid tree built from sample GitHub activity" width="480" />
  <br />
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tree-legend.svg" alt="Legend for the tree: the crown climbs through time, tips are days, leaves are contributions, roots are repositories" width="480" />
</p>

```json
{ "username": "your-github-login", "preset": "tree" }
```

| Element             | Data it encodes                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Height of the crown | Time. One ring per calendar month, the oldest at the bottom; the days of a month sweep round their ring in date order      |
| Bright tips         | One per day. Dim when nothing happened, larger and brighter when busy                                                      |
| Glowing leaves      | One per contribution, clustered on that day's tip. Fresher leaves are brighter green; older ones fade through lime to gold |
| Roots               | Your public repositories. Size is stars, colour is the language colour (forks dimmer)                                      |
| Trunk and branches  | Decoration: a solid 3D model drawn crisp and lit, outside the glow                                                         |
| Foliage haze        | Decoration that follows activity; it is not a count                                                                        |

Leaf counts are honest. A day with N contributions grows exactly N leaves. Only past about 3,000
leaves, or on a very small point budget, are the counts scaled down proportionally, and
hovering a leaf in the viewer then reads "part of N contributions that day".

### Atom

<p align="center">
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/atom.webp" alt="An animated atom built from sample GitHub activity" width="480" />
  <br />
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/atom-legend.svg" alt="Legend for the atom: balls are languages, kitten stars are days, ring beads are repositories" width="480" />
</p>

```json
{ "username": "your-github-login", "preset": "atom" }
```

| Element                                | Data it encodes                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Balls on the rings                     | Your top six languages. Radius follows the square root of the language's share of your code, and each ball wears its logo |
| Bright stars on the kitten             | One per day of the last year. Older days sit low and newer days high; dim when quiet, larger when busy                    |
| Beads on the rings                     | Your public repositories. Size is stars, colour is the language colour (forks dimmer)                                     |
| Rings, faint lines, glow and starfield | Decoration only                                                                                                           |

A few things worth knowing:

- Each ball completes whole revolutions per loop, so the animation loops seamlessly.
- Language logos come from [Devicon](https://devicon.dev). A language without a logo gets a plain
  ball in its GitHub colour.
- In the interactive viewer each ball turns to face you, and hovering one shows the language and
  its share of your code.

## Where the images live

The animation changes every day, and committing a new binary daily would bloat your repository
by hundreds of megabytes a year. With `publish-branch: starforge-assets` (as in the example
workflow), the Action publishes the images to that branch as a **single force-pushed commit**,
so no history accumulates. Only the small `starforge/metrics.json` snapshot is committed to your
main branch. Point your README at the raw URLs shown below.

The `publish-branch` input needs the workflow permission `contents: write`.

## Add the legend

Put the legend directly under the animation so visitors can see that it is data. The legend is
named after the preset, for example `atom-legend.svg`:

```html
<p align="center">
  <img
    src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/atom.webp"
    alt="Animated atom built from my GitHub activity"
    width="480"
  />
  <br />
  <img
    src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/atom-legend.svg"
    alt="Legend for the atom: my languages, days and repositories"
    width="480"
  />
</p>
```

## Explore in 3D

The animation is a compact teaser. The interactive viewer renders the same data in real time,
with far more points. Drag to orbit, scroll to zoom, and hover a day, a repository, a leaf or a
language ball to read the data behind it. Link to it from your README with your own repository in
the query string:

```markdown
[Explore in 3D →](https://shynechikwapulo.github.io/Starforge/?repo=YOUR-LOGIN/YOUR-REPO)
```

The viewer reads `starforge/metrics.json` from that repository on GitHub, so nothing is uploaded
anywhere else. Optional parameters:

| Parameter                         | Default              | Meaning                                             |
| --------------------------------- | -------------------- | --------------------------------------------------- |
| `repo=owner/name`                 | none                 | Repository containing `starforge/metrics.json`      |
| `user=login`                      | none                 | Shortcut for `repo=login/login` (your profile repo) |
| `branch=name`                     | `main`               | Branch to read the metrics from                     |
| `preset=name`                     | `galaxy`             | `galaxy`, `tunnel`, `tree` or `atom`                |
| `particles=n`                     | `12000`              | Point count (1,000 to 60,000)                       |
| `seed=n`                          | `1`                  | Changes the scattered dust, not your data           |
| `bloom`, `exposure`, `brightness` | `0.35`, `1.2`, `0.9` | Lighting                                            |

With no `repo` or `user` it shows sample data.

## Configuration

All keys except `username` are optional.

| Key               | Default                                           | Meaning                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `username`        | required                                          | GitHub login to visualise                                                                                                                                                                                                          |
| `preset`          | `"galaxy"`                                        | `"galaxy"`, `"tunnel"`, `"tree"` or `"atom"`. Output files are named after it, for example `atom.webp`                                                                                                                             |
| `outputDir`       | `"starforge"`                                     | Where files are written                                                                                                                                                                                                            |
| `format`          | `"webp"`                                          | `"webp"` (small, lossy) or `"apng"` (lossless, large)                                                                                                                                                                              |
| `width`, `height` | the preset's own size                             | Pixel size: width 32 to 1600, height 32 to 1000                                                                                                                                                                                    |
| `frames`, `fps`   | `60`, `15`                                        | Loop length (2 to 240 frames) and speed (1 to 60)                                                                                                                                                                                  |
| `quality`         | `80`                                              | Lossy WebP quality, 0 to 100                                                                                                                                                                                                       |
| `bloom`           | `0.9`                                             | Glow strength, 0 to 3; `0` turns it off. Solid parts (the tree's wood, the atom's balls) never glow                                                                                                                                |
| `seed`            | `1`                                               | Changes the scattered dust, not your data                                                                                                                                                                                          |
| `legend`          | `true`                                            | Also write `<preset>-legend.svg`, a caption strip that spells out the data                                                                                                                                                         |
| `card`            | `false`                                           | Also write `card.svg`, a neon HUD profile card (see [Profile card](#profile-card))                                                                                                                                                 |
| `theme`           | `"dark"`                                          | `"dark"`, `"light"` or `"both"`. `both` also writes a second set named with `-light`, drawn for white pages                                                                                                                        |
| `background`      | navy for a plain `dark` run, `"github"` otherwise | `"github"`, `"transparent"`, or a page colour such as `"#0d1117"` (see [Light and dark pages](#light-and-dark-pages))                                                                                                              |
| `hero`            | `false`                                           | Also write `hero.svg`, a large neon HUD banner and profile card (see [Hero card](#hero-card))                                                                                                                                      |
| `heroCharacter`   | none                                              | A folder with `sprite.webp` and `meta.json`: the hero card's animated character                                                                                                                                                    |
| `heroImage`       | none                                              | Glass skin: a PNG, JPEG or WebP portrait for the hero                                                                                                                                                                              |
| `heroText`        | none                                              | Glass skin: your own hero sentence, up to 220 characters                                                                                                                                                                           |
| `presetCard`      | `false`                                           | Also write `<preset>-card.svg`, the animation inside a neon HUD card (see [Preset cards](#preset-cards))                                                                                                                           |
| `page`            | `false`                                           | Draw the hero and preset cards as pieces of one stacked page, and also write `footer.svg` (see [Page theme](#page-theme))                                                                                                          |
| `divider`         | none                                              | With `page`: also write `divider.svg`, a section heading with this title                                                                                                                                                           |
| `presets`         | none                                              | Several presets in one run, such as `["galaxy", "tree"]`; takes the place of `preset` (see [Several presets](#several-presets))                                                                                                    |
| `skin`            | `"cyberpunk"`                                     | The look of every card: `"cyberpunk"`, `"default"` or `"glass"` (see [Skins](#skins))                                                                                                                                              |
| `skinAccent`      | none                                              | The accent colour of the `"default"` skin, as `"#rrggbb"` or `"#rgb"`; the other skins keep their own colours (see [Skins](#skins))                                                                                                |
| `motion`          | `"full"`                                          | How much the cards move: `"full"`, `"calm"` or `"still"` (see [Motion](#motion))                                                                                                                                                   |
| `blend`           | `false`                                           | Draw with no ground, border, rails or frame, so the cards melt into any README; with `theme` `"both"` also write `-light` twins (see [Blend](#blend))                                                                              |
| `infoCards`       | none                                              | Info cards to draw, such as `["languages", "heatmap"]`; each is written as `<id>-card.svg` (see [Info cards](#info-cards))                                                                                                         |
| `techStack`       | none                                              | The technologies for the `"tech"` card: a list of names, or named groups of names (see [Info cards](#info-cards)). Required when `infoCards` has `"tech"`                                                                          |
| `links`           | none                                              | The links for the `"links"` card: a list of `{ "label", "url", "icon" }` (the icon is optional). Addresses must start with https://, http:// or mailto:. Required when `infoCards` has `"links"`, and always written to `links.md` |
| `quote`           | none                                              | The quote for the `"quote"` card: a string, or an object with `text`, `author` and `source` (the last two optional); at most 400 characters of text. Required when `infoCards` has `"quote"`                                       |
| `quotes`          | none                                              | A new quote each day: a list, or the path of a JSON file holding one, such as `"quotes.json"`. Each entry has `text` (or `quote`) and optionally `author` and `source`. Takes the place of `quote`                                 |
| `saveMetrics`     | `true`                                            | Also write a `metrics.json` snapshot                                                                                                                                                                                               |

Smaller files are mostly a matter of size and length: the previews in the [gallery](#gallery) are
480 pixels wide, 48 frames at 16 fps, quality 70.

## Profile card

<p align="center">
  <img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/card.svg" alt="A neon HUD profile card built from sample GitHub activity" width="640" />
</p>

Besides the 3D presets, Starforge can draw a flat profile card with your headline numbers. Turn it on
in `starforge.config.json`:

```json
{ "username": "your-github-login", "preset": "atom", "card": true }
```

The Action then publishes `card.svg` next to the other images, and you embed it the same way:

```html
<img
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/card.svg"
  alt="My GitHub profile card"
  width="640"
/>
```

| Part of the card | What it shows                                                                          |
| ---------------- | -------------------------------------------------------------------------------------- |
| Header           | Your name and login, with your followers, repositories and the year you joined         |
| Languages        | Your five biggest languages, with their share of your code                             |
| Main panel       | Stars earned, commits in the last year, pull requests merged and reviews               |
| Merge rate       | The share of the pull requests you opened that were merged, as a dial                  |
| Streak           | Your current and longest streak of active days, and the last two weeks as bars         |
| Bottom bar       | Your first pinned project, or your most starred one, and the last 12 weeks of activity |

A few things worth knowing:

- The card has its own dark background, so it reads on a light or a dark page, whatever `theme` the
  other images use.
- Its text is drawn as vector outlines, so it looks the same on every machine and needs no
  font. The dial sweeps in and the neon edges pulse; a viewer that prefers reduced motion sees it
  still.
- A section with no data shows a dash. Pull request numbers need a token that can read them, and
  a profile with no pull requests shows "NO PR DATA".

## Hero card

A bigger sibling of the profile card: a 4:3 neon HUD that works as a profile README's banner and
profile card in one. Your name and chips run along the top, your eight biggest languages down the
left, your headline numbers in the middle, and on the right your streak, your pinned project and
an animated character standing in front of slowly turning rings. Your name is set in capitals, with
the first letter of each word drawn larger; accents are dropped, and a name with no Latin letters
(or none at all) shows your login instead.

```json
{ "username": "your-github-login", "hero": true, "heroCharacter": "assets/character" }
```

The Action publishes `hero.svg` next to the other images. Embed it full width:

```html
<img
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/hero.svg"
  alt="My GitHub profile"
  width="100%"
/>
```

The character is yours to bring: Starforge itself ships none (the
[template](https://github.com/ShyneChikwapulo/starforge-template) includes one, with its credit).
`heroCharacter` is a folder in your
repository holding `sprite.webp` (or `sprite.png`), a horizontal strip of equally sized frames,
and a `meta.json` such as `{ "width": 380, "height": 500, "frames": 30, "fps": 8 }`. The card plays
the strip with a plain CSS animation, forwards and then back, so it loops without a seam and
animates on GitHub. Leave `heroCharacter` out and the card has no character. Frames are drawn at
380 × 500 units to fill the slot. For a sharper picture, bake larger frames and add `"density"`
to `meta.json`: a density of 1.5 draws frames of 570 × 750 at the slot size.

To make a strip from a rigged glTF/GLB model with an idle animation, use the scripts in
[`scripts/`](scripts): `extract-gltf-textures.py`, `preview-character.ts` (a contact sheet, to check
which way the model faces and how it looks before baking), `bake-character.ts` and
`build-sprite.py`. Their headers show the commands. A model with no rig, such as a static sculpt,
can still be animated: `scripts/blender/bake-cyber-samurai.py` has Blender render the frames with a
procedural idle. Check the licence of any model you use, because its terms decide whether you may
publish renders of it. Nothing from your model is stored in Starforge.

As with the profile card, the text is drawn as vector outlines, the animation is plain CSS, and a
viewer that prefers reduced motion sees the card still.

### Glass hero

With `"skin": "glass"` the hero is an identity card: your name, top three languages, a sentence built
from your data and a portrait. Point `heroImage` at a PNG, JPEG or WebP in your repository; a
cut-out with a transparent background looks best, and without one your initials are drawn.
`heroText` replaces the sentence with your own words. Note that a portrait committed to a public
repository is public.

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/hero-glass.svg" alt="The glass hero card built from sample GitHub activity, with initials in place of a portrait" width="100%" />

## Preset cards

Any preset can be wrapped in a neon HUD card: a title bar with your headline numbers, the animation
in a framed window, and the legend as HUD chips, with your languages and your last twelve weeks
underneath. One file replaces the animation and its legend strip.

```json
{ "username": "your-github-login", "preset": "atom", "presetCard": true }
```

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/galaxy-card.svg" alt="The galaxy preset in a HUD card" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/atom-card.svg" alt="The atom preset in a HUD card" width="100%" />

The Action publishes `<preset>-card.svg` (here `atom-card.svg`) next to the other images. Embed it
full width:

```html
<img
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/atom-card.svg"
  alt="My GitHub activity as an atom"
  width="100%"
/>
```

A few things worth knowing:

- Wide presets (galaxy and tunnel) put the animation across the card with the legend under
  it. Square presets (tree and atom) put a legend panel beside it. The layout follows the shape of
  the animation.
- Every card is 1200 units wide and as tall as its content, rounded up to a multiple of 60, so
  cards shown at full width line up and stack neatly.
- The animation is embedded in the SVG, so the file is a little larger than the animation itself.
  GitHub plays an animated WebP inside an SVG image.
- The card has its own dark background, so `presetCard` works with `theme` set to `"dark"` or
  `"both"` (it uses the dark set) but not `"light"`.
- As with the other cards, the text is vector outlines and the motion is plain CSS; a viewer that
  prefers reduced motion sees the chrome still.

## Blend

By default a card is drawn on its own near-black ground, with rails and a frame along its edge. On a
README that shows as a slab with a double border: the card's frame, then GitHub's own box. `blend`
draws every piece with **no ground at all** and nothing around it: no rails, caps or frame, only a
soft haze of the accent just inside each side that fades to nothing at the very edge, and a faint
grid. The page shows through in whatever colour it is, so a card has no edge to see on GitHub's dark
theme, on its dimmed and high-contrast themes, or in the darker colours of the mobile app, and a
stacked page is one continuous panel with only the thin inner lines left visible. It works with
every skin and with `skinAccent`.

Pieces drawn this way have light text on a dark panel, so on a white page they would be hard to
read. Set `"theme": "both"` as well and every piece is also written as a **light twin** with
`-light` in its name (`hero-light.svg`, `languages-card-light.svg`, `atom-card-light.svg` and so
on): dark text, panels in GitHub's light greys, and an accent that reads on white. That accent is
purple for the cyberpunk skin and green for the default skin; a `skinAccent` is darkened until its
contrast against white is at least 4.5:1.

```json
{ "username": "your-github-login", "hero": true, "page": true, "blend": true, "theme": "both" }
```

Show the right file with a `<picture>` element; the `<img>` inside is the fallback and keeps
`align="top"` so stacked pieces still join:

```html
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/hero.svg"
  />
  <source
    media="(prefers-color-scheme: light)"
    srcset="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/hero-light.svg"
  />
  <img
    align="top"
    src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/hero.svg"
    width="100%"
    alt="My GitHub profile"
  /> </picture
><br />
```

A few things worth knowing:

- GitHub's own appearance setting decides which file a `<picture>` shows, not your operating
  system's: with a single theme chosen on GitHub, that theme wins.
- A renderer that does not understand `<picture>` (some mirrors, e-mail and editor previews) shows
  the dark file, which is hard to read on white.
- With `blend` but without `"theme": "both"` you only get the dark files, which suit dark pages.
- A preset's picture keeps a solid ground, dark (`#0d1117`) or white, because transparency costs
  about 23 percent more to decode and makes the file bigger. Its window is a framed screen with its
  own thin outline, so a slightly different page colour does not show it as a slab.

## Motion

Every animated card is plain CSS inside an SVG image, and a browser repaints an animated image as a
whole, again and again, while anything in it moves. A README page is several images, each on its own
clock, so a page full of lively pieces adds up. `motion` trades movement for cost:

| `motion`  | What moves                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"full"`  | Everything, smoothly. The default.                                                                                                                                                          |
| `"calm"`  | The hero, the profile card and the preset cards keep moving, in steps: with a hero character the pulse and the rings tick on the character's own frame beat. The rest of the page is still. |
| `"still"` | Nothing moves, except a preset's own animated picture, which is the content.                                                                                                                |

`prefers-reduced-motion` is honoured in every mode.

One exception to "the rest of the page is still": the [contribution graph](#info-cards) grows once when it loads, in `"full"` and `"calm"`, and then stands still, so it costs nothing afterwards. `"still"` draws it finished. Its growth is SVG animation, which `prefers-reduced-motion` does not switch off, so use `"still"` if that matters to you.

Measured on a page of seven pieces (a hero, a divider, four info cards and a footer), in Chrome on a
Mac with a GPU, Chrome's own task manager showed about 20 to 25 percent of a core for `"full"`, 3 to 4
percent for `"calm"` and close to nothing for `"still"`. Without GPU rasterisation the gap is far
wider: in a software-rendered test the same kind of page asked for more than a core with `"full"` and
about a third of one with `"calm"`. These are single measurements, not a benchmark; check your own
page in your browser's task manager.

## Info cards

Plain cards made of numbers, bars and grids: no 3D scenes and nothing that loops, just your data laid out to be read at a glance. Each one is drawn in a frame like the preset cards, with headline chips on the title bar and a legend underneath that says what the numbers are and where they come from.

```json
{ "username": "your-github-login", "infoCards": ["languages", "heatmap", "opensource", "rhythm"] }
```

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/languages-card.svg" alt="The languages info card, built from sample GitHub activity" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/heatmap-card.svg" alt="The activity heatmap info card, built from sample GitHub activity" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/opensource-card.svg" alt="The open source info card, built from sample GitHub activity" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/rhythm-card.svg" alt="The rhythm info card, built from sample GitHub activity" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/graph-card.svg" alt="The contribution graph info card, built from sample GitHub activity" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tech-card.svg" alt="The tech stack info card, with logos for the technologies listed in the config" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/links-card.svg" alt="The links info card, with a glyph, a label and an address for each link listed in the config" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/quote-card.svg" alt="The quote info card, with a quote chosen in the config set large and its author under it" width="100%" />

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/overview-card.svg" alt="The overview info card: a language donut, a radar of commits, issues, pull requests, reviews and new repositories, and the contribution, star and fork totals" width="100%" />

The Action publishes `<id>-card.svg` (for example `languages-card.svg`) next to the other images. Embed each one full width:

```html
<img
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/languages-card.svg"
  alt="My languages by share of code"
  width="100%"
/>
```

| Card         | Chips                                      | What it shows                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `languages`  | Number of languages, total size of code    | Share of code as one stacked bar, then the largest ten languages with their size, the number of repositories and their share; the rest are summed                                                                                          |
| `heatmap`    | Contributions, active days, longest streak | One cell per day of the last 12 months, a column per week, in the skin's colours                                                                                                                                                           |
| `opensource` | Merged all time, merge rate, reviews       | Pull requests you opened and had merged in the last 12 months, the merge rate, and up to six projects you do not own that you have had pull requests merged into, with their stars                                                         |
| `rhythm`     | Busiest weekday, peak month                | Your contributions summed by weekday and by month over the last 12 months, as two bar charts; the first and last month are partial and drawn with a dashed outline                                                                         |
| `graph`      | Contributions, active days, busiest day    | One isometric bar for every day of the last 12 months, laid out like the heatmap (a column per week, the oldest at the top left), with a height ruler, month names and a flag on the busiest day                                           |
| `tech`       | Number of technologies                     | The technologies you list in `techStack` (a list, or named groups), each as a tile with its logo from Devicon; a name with no logo is drawn as text, and the run prints a warning. A list you chose, not something measured from your code |
| `links`      | Number of links                            | The links you list in `links`, as tiles with the site's glyph, your label and the address. The same links are written to `links.md` to paste under the card, because an image cannot be clicked on GitHub                                  |
| `quote`      | none                                       | A quote you chose in the config, set large, with its author and source if you gave them. Shown as you wrote it                                                                                                                             |
| `overview`   | Repositories, languages                    | A donut of your five largest languages, a five-axis radar of commits, issues, pull requests, reviews and new repositories on a log scale, and your contributions, stars and forks. Needs nothing in the config                             |

Each legend states its own rules, so the numbers are never a mystery:

- **Languages** counts bytes of code in your public repositories that are not forks, as GitHub counts them. Archived repositories are included. It reads up to your 500 most starred repositories, and the 10 largest languages of each.
- **Heatmap** counts commits, pull requests, issues and reviews, as your GitHub profile shows them. The colour steps are quartiles of your own busy days, so they show how a day compares with your other days, not a raw count.
- **Open source** counts the pull requests you opened in the last 12 months and how many of those are merged, so one that is still open counts against the merge rate. The list shows repositories you do not own, most stars first, taken from your 100 most recently updated merged pull requests, and its bars use a log scale. The reviews chip appears only when you have reviews, counted as your profile shows them.
- **Rhythm** sums the same daily counts as the heatmap by weekday and by calendar month. These are totals, not averages, and each chart has its own scale. The first and last month are partial and drawn with a dashed outline.
- **Graph** draws the same days as the heatmap as bars in a 30 degree isometric view. A bar's height is the logarithm of that day's contributions against your busiest day, so one huge day does not flatten the rest, and every active day gets at least a small bar; the ruler in the corner shows the scale. Colour uses the heatmap's quartile steps. The flag marks your busiest day with its date and its real count (the latest one if several tie), months in the first two weeks get no name, and MON, WED and FRI stand beside the newest week, where no bar can hide them. The bars grow once when the image loads, in a wave from the oldest week, and then stand still; with `motion` set to `"still"` the graph is drawn finished.
- **Tech stack** shows what you put in `techStack`: a list (`["Python", "C#", ".NET"]`) or named groups (`{ "Languages": ["C#"], "Tools": ["Git"] }`), as tiles of logo and name. A name is matched however you write it (`C#`, `.NET`, `node.js`, `SQL Server`, `mssql`), and about 120 logos are built in, from [Devicon](https://devicon.dev) (MIT). A logo that is one flat dark colour (GitHub, Rust, Express) is drawn in the card's text colour, so it works on dark and light pages. A name with no logo is drawn as text and the run prints a warning naming it, so nothing is dropped or invented. This card is a list you chose, not a measurement: the languages card measures your code.
- **Links** shows the `links` you list (`{ "label": "GitHub", "url": "https://github.com/you" }`, plus an optional `icon`) as tiles with the site's glyph in the skin's accent, your label and the address. The site is recognised from the address (`github.com`, `linkedin.com`, `x.com`, `youtube.com`, `discord.gg`, `medium.com`, `dev.to` and about fifty more, glyphs from [Simple Icons](https://simpleicons.org), CC0); a `mailto:` link gets an envelope, and a site it does not know gets a plain globe, never a made-up logo. A mistyped `icon` is named in a warning. **A link inside an image cannot be clicked on GitHub**, so every run also writes `links.md` next to the images, with the same links as markdown to paste under the card (the run log prints the one-line version). Only `https://`, `http://` and `mailto:` addresses are accepted.
- **Quote** shows the `quote` you give: a string, or `{ "text", "author", "source" }` (the last two optional, up to 400 characters of text), set large in mixed case. The size follows the length, from 34 down to 20 pixels. Typographic quotes and dashes become plain ones, accents are dropped (`é` becomes `e`), and a character the card font has no glyph for, such as an emoji or Chinese, is left out with a warning in the run log that names it. It is your text, shown as you wrote it.
- **Overview** is a dashboard in one card: a donut of your five largest languages (the languages card has the full list), a five-axis radar of commits, issues, pull requests, reviews and repositories you created, and three big numbers (contributions in the window, total stars and forks). The radar is on a log scale, with rings at 1, 10, 100 and so on up to the smallest power of ten, at least 100, that holds your biggest number, and every axis prints its real count. Repos are repositories created in the window, forks not counted, worked out from the repositories Starforge reads (at most the 500 most starred).

A few things worth knowing:

- Info cards take the `skin` like every other card. In the default skin the heatmap uses GitHub's greens.
- Every card is 1200 units wide and as tall as its content, rounded up to a multiple of 60, so cards shown at full width line up and stack neatly.
- Names are set in capitals, and characters the baked font does not have are dropped.
- As with the other cards, the text is vector outlines and the motion is the pulsing edge, which a viewer that prefers reduced motion sees still. The graph also grows once when it loads (see [Motion](#motion)).

## Page theme

Cards drawn on their own are closed frames. With `page: true` the hero and the preset cards are
drawn as pieces of one long page instead: continuous rails run down both sides, and every piece
joins the next without a seam, so a README made of them reads as a single HUD. The pieces are:

- the **hero**, with a cap along the top,
- any number of **preset cards**, with no cap,
- any number of **info cards** (`infoCards`), also with no cap,
- an optional **divider** (`"divider": "Presets"`), a section heading, and
- a **footer**, which closes the page with a bottom cap.

<img align="top" src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/page-divider.svg" width="100%" /><br>
<img align="top" src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/tree-page.svg" width="100%" /><br>
<img align="top" src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/page-footer.svg" width="100%" />

```json
{
  "username": "your-github-login",
  "preset": "galaxy",
  "hero": true,
  "presetCard": true,
  "page": true,
  "divider": "Presets"
}
```

That writes `hero.svg`, `<preset>-card.svg`, `divider.svg` and `footer.svg`. Stack them in your
README with `align="top"` and a line break after each image:

```html
<img align="top" src="URL/hero.svg" width="100%" /><br />
<img align="top" src="URL/divider.svg" width="100%" /><br />
<img align="top" src="URL/galaxy-card.svg" width="100%" /><br />
<img align="top" src="URL/footer.svg" width="100%" />
```

Plain `<img>` tags leave a thin gap under each image, which breaks the rails. We tried four ways of
writing them on a real GitHub README, and this was the only one with no gap and unbroken rails,
even zoomed in.

A few things worth knowing:

- Every piece is 1200 units wide and as tall as a multiple of 60. The rails, rungs and grid repeat
  every 60 units, which is what lets pieces join in any order.
- The page is dark, so `page` works with `theme` set to `"dark"` or `"both"` but not `"light"`.
- The compact profile card (`card`) is a separate 800 × 500 card and is not part of the page.
- To draw several presets in one run, set `presets` (see [Several presets](#several-presets)).

## Several presets

One run can draw several presets. List them in `presets`:

```json
{
  "username": "your-github-login",
  "presets": ["galaxy", "tree", "atom"],
  "hero": true,
  "presetCard": true,
  "page": true,
  "divider": "Presets"
}
```

The data is collected once and every preset is drawn from it, with the same look. Each preset keeps
its own file names (`galaxy.webp`, `tree-card.svg`, `atom-legend.svg` and so on), and the shared
pieces (`hero.svg`, `card.svg`, `divider.svg`, `footer.svg`) are written once. The Action publishes
every file in one push, so the whole set lands on your assets branch together, and a page is just
the pieces in order:

```html
<img
  align="top"
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/hero.svg"
  width="100%"
/><br />
<img
  align="top"
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/divider.svg"
  width="100%"
/><br />
<img
  align="top"
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/galaxy-card.svg"
  width="100%"
/><br />
<img
  align="top"
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/tree-card.svg"
  width="100%"
/><br />
<img
  align="top"
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/atom-card.svg"
  width="100%"
/><br />
<img
  align="top"
  src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/footer.svg"
  width="100%"
/>
```

A few things worth knowing:

- `presets` takes the place of `preset`. If both are set, `preset` is ignored. A preset can be
  listed once.
- `width` and `height` apply to every preset. With several presets, leave them out so each one is
  drawn at its own size.
- Rendering time adds up. The atom is the slowest preset, so a run with all five takes a few
  minutes. That is fine for a scheduled run, but not for something you re-run by hand.

## Fresh images

GitHub shows README images through an image proxy that can keep serving an old copy of a URL for a
long time, so an image you have just regenerated may not appear. The Action's `version` output is
a short hash of the files it generated, and it changes whenever an image does. Put it on your image
URLs and every new image is a new URL:

```yaml
- uses: ShyneChikwapulo/Starforge@main
  id: starforge
  with:
    publish-branch: starforge-assets

- name: Point the README at these images
  env:
    VERSION: ${{ steps.starforge.outputs.version }}
  run: |
    sed -i -E "s#(starforge-assets/[A-Za-z0-9_-]+\.svg)(\?v=[0-9a-f]+)?#\1?v=${VERSION}#g" README.md
```

Commit the README together with your metrics snapshot, as the
[example workflow](examples/workflows/starforge.yml) does. The Action's outputs are `directory`
(where the images were written), `files` (the ones it publishes) and `version`.

## Skins

Every card can be drawn in one of three looks, chosen with `skin`:

- `cyberpunk` (the default): yellow on black, cut corners, a glow, pulsing bars and, on the hero, a
  jagged display font for your name.
- `default`: GitHub's own dark colours, rounded corners and flat borders, with no glow, no
  decoration and no motion but the dial's sweep. A calmer choice for a work profile.
- `glass`: deep green wallpaper, aqua accents, frosted panels and a faint dot grid, with a pale
  light version. Its hero is an [identity card](#glass-hero). Set `"theme": "both"` with
  `"blend": true` to draw both versions, as the
  [glass template](https://github.com/ShyneChikwapulo/starforge-glass-template) does.

<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/card.svg" alt="The profile card in the cyberpunk skin" width="49%" />
<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/card-default.svg" alt="The profile card in the default skin" width="49%" />
<img src="https://raw.githubusercontent.com/ShyneChikwapulo/Starforge/examples/card-glass.svg" alt="The profile card in the glass skin" width="49%" />

```json
{ "username": "your-github-login", "skin": "default", "hero": true, "presetCard": true }
```

The skin applies to every card in a run (the profile card, the hero, the preset cards, the divider
and the footer), so a page is always consistent. It is not `theme`, which chooses light or dark ink
for the 3D animations themselves. The default skin is dark only for now, and its cards blend best
with animations drawn on `background: "github"`.

The `default` skin takes your own accent colour with `skinAccent`, as `"#rrggbb"` or `"#rgb"`:

```json
{ "username": "your-github-login", "skin": "default", "skinAccent": "#ff2e88" }
```

It recolours the bars, rings and heatmap steps on every card and page piece. The 3D animations keep
their own palettes. The accent has to stand out against the card background, with a contrast of at
least 3:1, or the run stops with an error that says by how much it misses. The other skins keep their own colours, so setting `skinAccent` with one of them is also an error.

## Light and dark pages

Out of the box the images keep their dark navy background. To make them blend into the page,
set `theme`:

```json
{ "username": "your-github-login", "preset": "atom", "theme": "both" }
```

`both` writes the usual files and a second set for white pages, named with `-light`
(`atom-light.webp`, `atom-light-poster.png`, `atom-light-legend.svg`). Each set is painted on
GitHub's default page colour, `#0d1117` for dark and `#ffffff` for light, so it blends in on
GitHub's default dark and light themes and the files stay small. The light set is drawn in
darker, ink-like colours with a gentler glow, because a glow that suits a dark page would wash
out on a white one. Use `"theme": "light"` for only the light set. A run with `both` renders
twice, so it takes roughly twice as long.

### Choosing a background

| `background`    | What it does                                                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| left out        | The original navy for a plain `dark` run, and `"github"` for `light` and `both`                                                         |
| `"github"`      | `#0d1117` for the dark set and `#ffffff` for the light set. Small files. A faint edge shows on GitHub's other dark themes               |
| `"transparent"` | No page colour, so it blends into any theme. In our tests the files were four to five times larger, because the alpha is stored exactly |
| `"#rrggbb"`     | Your own page colour, for a single theme. With `both`, use `"github"` or `"transparent"` instead                                        |

Both sets must come from one run, because the Action publishes exactly the files of the run that
made them. Then let the page pick one with a `<picture>` element; the dark image is the default:

```html
<picture>
  <source
    media="(prefers-color-scheme: light)"
    srcset="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/atom-light.webp"
  />
  <img
    src="https://raw.githubusercontent.com/YOUR-LOGIN/YOUR-REPO/starforge-assets/atom.webp"
    alt="Animated atom built from my GitHub activity"
    width="480"
  />
</picture>
```

Do the same for the legend, with `atom-light-legend.svg` and `atom-legend.svg`. On GitHub the `<picture>` element follows GitHub's own theme setting (Settings, then Appearance), not only your operating system's: a single theme chosen there wins over the system setting, and "Sync with system" follows the system.

## Privacy

Starforge reads public data only. Contribution counts come from GitHub's contribution calendar,
so if your profile shows private contributions, the totals include anonymised counts of them (no
repository names or details). No private repository is ever queried.

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
GITHUB_TOKEN=$(gh auth token) pnpm --filter @starforge/cli starforge generate --config starforge.config.json
```

Animated WebP output needs libwebp's `img2webp` (`brew install webp`, or `apt-get install webp`).

To regenerate the [gallery](#gallery) previews from the built-in sample data, run `pnpm examples`.
It prints the command that publishes them to the `examples` branch, which the README links to.
The images live on that branch, not in `main`.

The 3D models and logos behind the `tree` and `atom` presets are baked into small data files by
scripts in [`scripts/`](scripts) (`bake-tree-model.ts`, `bake-atom-kitten.ts` and
`bake-language-icons.ts`). Only the baked results are committed.

## Credits

The `tree` preset's trunk and crown shape come from
["Stylized Tree"](https://sketchfab.com/3d-models/stylized-tree-2a00182b3ca4403da3f9e157184e4b42)
by [Daniel](https://sketchfab.com/danielpetrov), licensed under
[CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). The ground and grass were removed, the
model was rescaled, its wood was re-meshed and its leaves were resampled as points. Only that baked
result is in this repository (`packages/presets/src/tree-silhouette-data.ts`);
`pnpm exec tsx scripts/bake-tree-model.ts` rebuilds it from the original download.

The `atom` preset's nucleus comes from
["Github_kitten"](https://sketchfab.com/3d-models/github-kitten-83d5a6d1a12b4427bbfd662fbc478f8d)
by [m.adityamondal2003](https://sketchfab.com/m.adityamondal2003), licensed under
[CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). The model was posed at rest, rescaled
and resampled as points, with links between neighbouring points. Its language logos come from
[Devicon](https://devicon.dev) (MIT); the logos themselves are trademarks of their owners. Only the
baked results are in this repository (`packages/presets/src/atom-kitten-data.ts` and
`language-icons-data.ts`); `scripts/bake-atom-kitten.ts` and `scripts/bake-language-icons.ts`
rebuild them.

Starforge's 3D text is built from glyph outlines baked from
[Inter](https://rsms.me/inter/) SemiBold 4.1, licensed under the
[SIL Open Font License 1.1](licenses/Inter-OFL-1.1.txt). Only the baked triangle meshes are in
this repository (`packages/presets/src/text-font-data.ts`); `scripts/bake-text-font.ts` rebuilds
them. [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) lists every third-party work in this
repository.

The profile card's text is drawn from outlines baked from
[Rajdhani](https://fonts.google.com/specimen/Rajdhani) SemiBold by Indian Type Foundry, licensed
under the [SIL Open Font License 1.1](licenses/Rajdhani-OFL-1.1.txt). Only the baked outlines are
in this repository (`packages/exporters/src/card-font-data.ts`); `scripts/bake-card-font.ts`
rebuilds them.

The hero card's name is drawn from outlines baked from the capitals of
[Cyberpunk Regular](https://www.fonts4free.net/cyberpunk-font.html), whose download page lists the
author as Lyon ArtZ and the licence as MIT ([notice](licenses/Cyberpunk-Regular-MIT.txt)). The font
file carries no licence text of its own, so those are the terms the page states. Only the baked
outlines are in this repository (`packages/exporters/src/display-font-data.ts`);
`scripts/bake-display-font.ts` rebuilds them. Starforge is not affiliated with CD Projekt, whose
game shares the font's name.

The [template repository](https://github.com/ShyneChikwapulo/starforge-template) ships an animated character made from
"Cyber Samurai" by [KhoaMinh](https://sketchfab.com/duongminhkhoa231), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The model was rendered to animation
frames with added lighting and a procedural idle motion. Its full credit is in the template's
README and in `assets/character/ATTRIBUTION.md`.

## License

MIT
