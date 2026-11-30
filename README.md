# Small Beginnings, Great Endings

An interactive map of "small and simple things" in *The Lord of the Rings*,
*The Chronicles of Narnia*, and my own life. Each small thing is a glowing pin;
clicking it draws a thread to where its consequence landed and opens a story card.

**To open it:** double-click `index.html`. No internet, server, or install needed
(fonts load from Google when online and fall back to a built-in serif offline).

---

## Files

| File | What it is | Edit it? |
|---|---|---|
| `data.js` | **All the content**: maps, places, labels, entries, quotes | **Yes, this is the one** |
| `index.html` | Page structure | Rarely |
| `styles.css` | Colors, fonts, layout | Only for look-and-feel |
| `app.js` | All the behavior | No |
| `maps/*.svg` | Background art for each map (no text) | Optional: swap in your own |

---

## Editing `data.js`

Open `data.js` in any text editor (VS Code, Notepad, TextEdit in plain-text mode).
Save, then refresh the browser page.

### Fill in a quote

Find the entry and replace `"QUOTE TODO"` with your quote. Keep it inside the
quote marks, and add the page number to `source`:

```js
quote: "Your short quote from your own copy goes here.",
source: "The Fellowship of the Ring, “The Shadow of the Past”, p. ___",
```

If the quote itself contains a double quote mark, either use curly quotes
(“ ”) or put a backslash before it: `\"`.

### Fill in a My Life entry

Each My Life entry is a placeholder. Rewrite `title`, `actor`, `quote`, and
`changed`. `pairsWith` is the id of the book entry it matches (for example
`"phial"` or `"shasta"`); its card gets a button that jumps to that book entry.

### Add a new pin (a new small thing)

1. **Make sure its place exists.** In the same map's `places` list, either reuse
   a place id or add one:
   ```js
   { id: "weathertop", label: "Weathertop", x: 330, y: 230, labelSide: "r" },
   ```
   - `x` runs 0 (left) → 1000 (right); `y` runs 0 (**top**) → 700 (bottom).
   - `labelSide` puts the label to the right (`"r"`), left (`"l"`), top (`"t"`),
     or bottom (`"b"`) of the dot. `labelOffset: [dx, dy]` nudges it further.
   - Tip: to find coordinates, look at where nearby places sit and estimate.
2. **Add the entry** to that map's `entries` list. Copy an existing entry
   (everything from `{` to `},`) and change the fields:
   ```js
   {
     id: "weathertop-stand",          // unique, lowercase, no spaces
     title: "Sam stands at Weathertop",
     actor: "Samwise Gamgee",
     originPlace: "weathertop",       // where it began (a place id)
     consequencePlaces: ["rivendell"],// where it landed; [] = glow in place
     quote: "QUOTE TODO",
     source: "The Fellowship of the Ring, “A Knife in the Dark”",
     changed: "One or two sentences in your own words.",
     order: 3,                        // story order (timeline + presentation)
     dependsOn: []                    // ids this one needs (Remove-it mode)
   },
   ```
3. Save and refresh. The pin appears automatically, the timeline gains a step,
   and presentation mode includes it in `order`.

**Optional fields:**
- `when`: a date shown at the top of the card, for example `"2021"` or `"Summer 2026"`.
- `quote: ""` (empty) leaves the quote box off the card entirely; `"TODO"` shows
  a dashed reminder box instead.
- `note`: an extra line at the bottom of the card.
- `without`: your own caption for Remove-it mode, for example
  `"Without Bilbo's pity, the Ring is never destroyed."`

### Add, move, or remove a stop on My Life

My Life places use real coordinates (`lat`/`lon`) instead of x/y. Look up a
town ("Provo Utah latitude longitude") and paste the numbers; US longitudes
are negative.

```js
{ id: "moab", label: "Moab, UT", lat: 38.57, lon: -109.55, labelSide: "r" },
```

- The dotted road follows `journeyPath`, a list of place ids in order. A place
  can appear more than once (Provo is both an early stop and the end of the
  road). Set `journeyPath: true` to follow the order of the places list instead.
- To remove a stop, delete its line, its id in `journeyPath`, and any entry
  that uses it.
- The map covers California to Kansas (lat 30.7–47.8, lon −125.5 to −94.0).

### Dependencies and "great endings" (Remove-it mode)

- `dependsOn: ["phial"]` means "this can't happen without the phial." Removing
  the phial greys this entry out, and anything that depends on *it*, and so on.
- Each map has an `endings` list. Middle-earth's "The Ring is destroyed" depends
  on `bilbo-pity` and `sam-carries`. Add your own the same way.

### Use your own background image

Put the image in `maps/` and change that map's `background`:

```js
background: { src: "maps/my-drawing.jpg", fit: "none", opacity: 1 },
```

`fit: "none"` stretches the image to the 1000×700 map box so pin coordinates
line up. Use an image with a 10:7 shape (e.g. 2000×1400) for best results. To
hide the built-in region labels (e.g. if your image has its own), set
`showRegionLabels: false`.

### If something breaks

- **The page says "The map data didn't load":** there's a typo in `data.js`,
  usually a missing comma between entries, or a missing quote mark or bracket.
  Press **F12** → **Console**; it shows the line number.
- **A pin or thread is missing:** press F12 → Console. The page prints a
  warning such as `entry "phial": consequence place "cirith-ungl" is not a place
  on this map`, naming exactly which id is misspelled.

---

## Making one file to submit or share

`index.html` needs the other files next to it. To get a single file that works
anywhere, open a terminal in this folder and run:

```
python build.py
```

It writes `dist/Small Beginnings, Great Endings.html` (about 1.1 MB) with the
styles, scripts, content, map images, and fonts all inside. It opens with a
double-click and works offline. **Re-run it after every edit**, since the built
file is a snapshot. Fonts are kept in `fonts/` (SIL Open Font License), so
building needs no internet.

---

## Using it

| Action | How |
|---|---|
| Follow a thread | Click or tap a glowing pin (or Tab to it and press Enter) |
| Close the card | Escape, the ×, or click empty map |
| See everything | **Show all threads** |
| Story in order | Drag the **Timeline**, or press ▶ to play |
| "Without whom?" | **Remove it**, then click pins; **Reset** restores |
| Jump between my life and the books | The **Pairs with** / **In my life** buttons on cards |

### Presenting to the class

Press **P** (or the **Present** button). The page goes fullscreen with larger
text and starts with a blank map.

| Key | Does |
|---|---|
| → / PageDown / Space | Next small thing (draws its thread, opens its card) |
| ← / PageUp | Back |
| ↑ / ↓ | Previous / next map |
| P or Esc | Exit |

Presentation clickers usually send PageDown/PageUp, so they work too. On each
map, the great endings come last.

**Before class:** open the page once on the presenting laptop, press P, and try
a few arrow presses, since some browsers ask permission for fullscreen.

### Accessibility

Pins are keyboard buttons with spoken labels; cards are announced to screen
readers; all motion is replaced with instant changes when the computer's
"reduce motion" setting is on.

---

## Credits

Map art is original and stylized, drawn for this project; it is not traced from
or based on the published book maps. Story summaries are my own words; quotations
are from my own copies of the books.

Epigraph: Alma 37:6.
