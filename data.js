/* ==========================================================================
   STORY DATA: all content for "Small Beginnings, Great Endings".
   Edit this file freely; app.js never needs to change for content edits.

   Coordinates use each map's viewBox (1000 wide x 700 tall):
   x = 0 is the left edge, y = 0 is the TOP edge.

   PLACE fields
     id         unique within the map (used by entries)
     label      text shown on the map
     x, y       position
     labelSide  where the label sits: "r" (right, default), "l", "t" (top), "b" (bottom)
     labelOffset  (optional) [dx, dy] nudge for the label, e.g. [-20, 0]

   ENTRY fields
     id, title, actor            the small thing and who/what it is
     originPlace                 place id where it began
     consequencePlaces           array of place ids where it landed ([] = single-place glow)
     quote                       "QUOTE TODO": type your own short quote here
     source                      book + chapter
     changed                     1-3 sentences: what it changed
     order                       story-chronology number (for timeline + presentation)
     dependsOn                   entry ids this one needs (for "Remove it" mode)
     pairsWith                   (My Life only) id of a book entry
     note                        (optional) small extra line shown on the card

   ENDINGS: the "great endings" that depend on small things.
   ========================================================================== */

window.STORY_DATA = {
  settings: {
    title: "Small Beginnings, Great Endings",
    epigraph: "By small and simple things are great things brought to pass.",
    epigraphSource: "Alma 37:6",
    intro: "In Tolkien and Lewis, the smallest people, objects, and acts reach across the whole world. Choose a light on the map and follow its thread.",
    enterLabel: "Enter",
    defaultMap: "middle-earth"
  },

  maps: [
    /* ======================================================================
       MIDDLE-EARTH
       ====================================================================== */
    {
      id: "middle-earth",
      name: "Middle-earth",
      viewBox: "0 0 1000 700",
      // Swap in your own art: change src (any .svg/.png/.jpg in maps/).
      // fit: "none" stretches to the full 1000x700 box so coordinates line up;
      //      "xMidYMid meet" keeps the image's own proportions.
      background: { src: "maps/middle-earth.svg", fit: "none", opacity: 1 },
      showRegionLabels: true,

      // Decorative region / water labels (no pins).
      // kind: "region" (muted red caps), "water" (blue-green italic), "range" (small brown caps)
      regions: [
        { text: "Eriador",          x: 270, y: 165, kind: "region", size: 22 },
        { text: "Misty Mountains",  x: 392, y: 115, kind: "range",  size: 12, rotate: -90 },
        { text: "Mirkwood",         x: 660, y: 205, kind: "region", size: 20 },
        { text: "Rohan",            x: 548, y: 470, kind: "region", size: 20 },
        { text: "White Mountains",  x: 525, y: 550, kind: "range",  size: 11 },
        { text: "Gondor",           x: 545, y: 610, kind: "region", size: 22 },
        { text: "Mordor",           x: 865, y: 470, kind: "region", size: 26 },
        { text: "Rhûn",             x: 905, y: 300, kind: "region", size: 20 },
        { text: "Anduin",           x: 552, y: 235, kind: "water",  size: 13, rotate: 82 },
        { text: "The Great Sea",    x: 120, y: 590, kind: "water",  size: 20, rotate: -28 }
      ],

      places: [
        { id: "shire",          label: "The Shire",            x: 170, y: 250, labelSide: "l" },
        { id: "barrow-downs",   label: "Barrow-downs",         x: 240, y: 265, labelSide: "b" },
        { id: "bree",           label: "Bree",                 x: 290, y: 245, labelSide: "t" },
        // Rivendell sits just west of the Misty Mountains here (moved from 440,215).
        { id: "rivendell",      label: "Rivendell",            x: 380, y: 210, labelSide: "l" },
        { id: "goblin-caves",   label: "Goblin caves",         x: 420, y: 180, labelSide: "r" },
        { id: "moria",          label: "Moria",                x: 425, y: 320, labelSide: "l" },
        { id: "lothlorien",     label: "Lothlórien",           x: 490, y: 345, labelSide: "b" },
        { id: "amon-hen",       label: "Amon Hen",             x: 590, y: 420, labelSide: "t" },
        { id: "emyn-muil",      label: "Emyn Muil",            x: 640, y: 395, labelSide: "r" },
        { id: "rohan-plains",   label: "Rohan plains",         x: 530, y: 430, labelSide: "r" },
        { id: "fangorn",        label: "Fangorn",              x: 465, y: 430, labelSide: "t" },
        { id: "orthanc",        label: "Isengard / Orthanc",   x: 415, y: 455, labelSide: "l" },
        { id: "dol-baran",      label: "Dol Baran",            x: 440, y: 445, labelSide: "r" },
        { id: "edoras",         label: "Edoras",               x: 470, y: 500, labelSide: "l" },
        { id: "druadan",        label: "Drúadan Forest",       x: 600, y: 515, labelSide: "t" },
        { id: "minas-tirith",   label: "Minas Tirith",         x: 640, y: 540, labelSide: "l" },
        { id: "pelennor",       label: "Pelennor Fields",      x: 665, y: 545, labelSide: "b", labelOffset: [-22, 0] },
        { id: "henneth-annun",  label: "Henneth Annûn",        x: 695, y: 495, labelSide: "t" },
        { id: "cirith-ungol",   label: "Cirith Ungol",         x: 725, y: 540, labelSide: "b", labelOffset: [14, 0] },
        { id: "black-gate",     label: "Black Gate",           x: 720, y: 420, labelSide: "r" },
        { id: "mount-doom",     label: "Mount Doom",           x: 790, y: 520, labelSide: "r" }
      ],

      endings: [
        {
          id: "ring-destroyed",
          title: "The Ring is destroyed",
          place: "mount-doom",
          dependsOn: ["bilbo-pity", "sam-carries"]
        }
      ],

      entries: [
        {
          id: "bilbo-pity",
          title: "Bilbo spares Gollum",
          actor: "Bilbo Baggins, a hobbit with a sword and a chance to kill",
          originPlace: "goblin-caves",
          consequencePlaces: ["mount-doom"],
          quote: "QUOTE TODO",
          source: "The Fellowship of the Ring, “The Shadow of the Past”",
          changed: "Because Bilbo held back his sword in the dark, Gollum lived to follow the Ring for decades. At the edge of the Fire, when Frodo could not let it go, it was Gollum who took it, and fell.",
          order: 1,
          dependsOn: []
        },
        {
          id: "barrow-blade",
          title: "Merry's blade from the Barrow-downs",
          actor: "An old dagger taken from a barrow, carried by a hobbit",
          originPlace: "barrow-downs",
          consequencePlaces: ["pelennor"],
          quote: "QUOTE TODO",
          source: "The Fellowship of the Ring, “Fog on the Barrow-downs”; The Return of the King, “The Battle of the Pelennor Fields”",
          changed: "The forgotten blade, made long ago to fight the Witch-king's realm, let Merry's stab break the spell that held the Nazgûl lord together, so Éowyn's stroke could end him.",
          order: 2,
          dependsOn: []
        },
        {
          id: "phial",
          title: "Galadriel's gift of the phial",
          actor: "A small glass holding the light of a star",
          originPlace: "lothlorien",
          consequencePlaces: ["cirith-ungol"],
          quote: "QUOTE TODO",
          source: "The Fellowship of the Ring, “Farewell to Lórien”; The Two Towers, “Shelob's Lair”",
          changed: "In Shelob's lair, the little light drove back a darkness no sword could reach. It carried Frodo and Sam through the pass into Mordor.",
          order: 3,
          dependsOn: []
        },
        {
          id: "box-of-earth",
          title: "A little box of earth for Sam",
          actor: "A plain grey box of garden soil and a single seed",
          originPlace: "lothlorien",
          consequencePlaces: ["shire"],
          quote: "QUOTE TODO",
          source: "The Fellowship of the Ring, “Farewell to Lórien”; The Return of the King, “The Grey Havens”",
          changed: "Sam's modest gift was enough to heal the scarred Shire: a golden tree in the Party Field and a year of plenty that people remembered for generations.",
          order: 4,
          dependsOn: []
        },
        {
          id: "brooch",
          title: "Pippin drops his elven brooch",
          actor: "Pippin, a captive hobbit, and a leaf-shaped clasp",
          originPlace: "rohan-plains",
          consequencePlaces: ["fangorn"],
          quote: "QUOTE TODO",
          source: "The Two Towers, “The Uruk-hai”",
          changed: "A tiny, deliberate act told Aragorn that Pippin was alive and thinking clearly, and kept the hunters following the trail toward Fangorn.",
          order: 5,
          dependsOn: []
        },
        {
          id: "ents",
          title: "Merry and Pippin meet Treebeard",
          actor: "Two lost hobbits in an old forest",
          originPlace: "fangorn",
          consequencePlaces: ["orthanc"],
          quote: "QUOTE TODO",
          source: "The Two Towers, “Treebeard”",
          changed: "Two small strangers stirred the slowest people in the world to act. The Ents marched on Isengard and broke Saruman's power.",
          order: 6,
          dependsOn: []   // intentionally independent of "brooch"
        },
        {
          id: "palantir",
          title: "Wormtongue hurls the palantír",
          actor: "Gríma Wormtongue, throwing in spite from Orthanc",
          originPlace: "orthanc",
          consequencePlaces: ["dol-baran", "black-gate"],
          quote: "QUOTE TODO",
          source: "The Two Towers, “The Voice of Saruman” and “The Palantír”",
          changed: "A stone thrown in spite fell into the Company's hands. Through it Aragorn showed himself to Sauron, helping draw the Eye toward the Black Gate and away from two hobbits crossing Mordor.",
          order: 7,
          dependsOn: ["ents"]
        },
        {
          id: "rooster",
          title: "A cock crows at the broken gate",
          actor: "An ordinary farmyard rooster",
          originPlace: "minas-tirith",
          consequencePlaces: ["pelennor"],
          quote: "QUOTE TODO",
          source: "The Return of the King, “The Siege of Gondor”",
          changed: "As the Witch-king stood in the ruined gate facing Gandalf, a common bird greeted the dawn. Morning had come, and with it the riders of Rohan.",
          order: 8,
          dependsOn: []
        },
        {
          id: "ghan",
          title: "Ghân-buri-Ghân guides the Rohirrim",
          actor: "The chieftain of the Wild Men of the woods",
          originPlace: "druadan",
          consequencePlaces: ["pelennor"],
          quote: "QUOTE TODO",
          source: "The Return of the King, “The Ride of the Rohirrim”",
          changed: "He led the host of Rohan around the enemy's road by a forgotten wagon-way, so they reached the battle unseen and in time.",
          order: 9,
          dependsOn: []
        },
        {
          id: "faramir",
          title: "Faramir is saved from the pyre",
          actor: "Pippin and Beregond, a hobbit and a guard who disobey",
          originPlace: "minas-tirith",
          consequencePlaces: [],   // single-location glow
          quote: "QUOTE TODO",
          source: "The Return of the King, “The Pyre of Denethor”",
          changed: "Faramir lived to be healed by the King, to serve as Steward, and to marry Éowyn.",
          order: 10,
          dependsOn: []
        },
        {
          id: "sam-carries",
          title: "Sam carries Frodo up the mountain",
          actor: "Samwise Gamgee, a gardener",
          originPlace: "cirith-ungol",
          consequencePlaces: ["mount-doom"],
          quote: "QUOTE TODO",
          source: "The Return of the King, “Mount Doom”",
          changed: "When Frodo could go no farther, Sam lifted him and climbed. Without that last stubborn kindness, the Quest would have ended on the mountainside.",
          order: 11,
          dependsOn: ["phial"]
        }
      ]
    },

    /* ======================================================================
       NARNIA
       ====================================================================== */
    {
      id: "narnia",
      name: "Narnia",
      viewBox: "0 0 1000 700",
      background: { src: "maps/narnia.svg", fit: "none", opacity: 1 },
      showRegionLabels: true,

      regions: [
        { text: "Narnia",           x: 640, y: 262, kind: "region", size: 30 },
        { text: "Northern Wilds",   x: 300, y: 92,  kind: "region", size: 16 },
        { text: "Western Wild",     x: 34,  y: 300, kind: "range",  size: 12, rotate: -90 },
        { text: "Archenland",       x: 660, y: 584, kind: "region", size: 20 },
        { text: "Calormen",         x: 220, y: 640, kind: "region", size: 20 },
        { text: "The Great River",  x: 680, y: 338, kind: "water",  size: 14, rotate: -4 },
        { text: "Eastern Ocean",    x: 950, y: 470, kind: "water",  size: 16, rotate: 90 }
      ],

      places: [
        { id: "lantern-waste",  label: "Lantern Waste & lamppost",   x: 230, y: 250, labelSide: "t" },
        { id: "tumnus-cave",    label: "Tumnus's cave",              x: 260, y: 280, labelSide: "b" },
        { id: "beavers-dam",    label: "Beavers' dam",               x: 380, y: 300, labelSide: "r" },
        { id: "beruna",         label: "Fords of Beruna",            x: 450, y: 340, labelSide: "t" },
        { id: "stone-table",    label: "Stone Table / Aslan's How",  x: 500, y: 380, labelSide: "b" },
        // Lucy's sighting: placed near the How; move freely.
        { id: "lucy-gorge",     label: "The gorge (near the How)",   x: 425, y: 398, labelSide: "l" },
        { id: "cair-paravel",   label: "Cair Paravel",               x: 860, y: 300, labelSide: "l" },
        { id: "ettinsmoor",     label: "Ettinsmoor",                 x: 500, y: 110, labelSide: "b" },
        { id: "underland",      label: "Ruined City (to Underland)", x: 560, y: 70,  labelSide: "r" },
        { id: "anvard",         label: "Anvard",                     x: 480, y: 590, labelSide: "b" },
        { id: "calormen-desert",label: "Calormen desert",            x: 500, y: 670, labelSide: "r" },
        { id: "utter-east",     label: "To the Utter East",          x: 965, y: 240, labelSide: "l" }
      ],

      endings: [],

      entries: [
        {
          id: "frank",
          title: "A London cabby becomes Narnia's first King",
          actor: "Frank, a cab driver from London",
          originPlace: "lantern-waste",
          consequencePlaces: [],   // single-location glow (the creation)
          quote: "QUOTE TODO",
          source: "The Magician's Nephew",
          changed: "An ordinary working man, honest and kind, was crowned the first King of Narnia, and the royal line of Archenland came down from his family.",
          note: "Order 0 uses Narnian (in-world) chronology: the creation of Narnia comes first in its history, though the book was published sixth.",
          order: 0,
          dependsOn: []
        },
        {
          id: "tumnus",
          title: "Tumnus decides not to betray Lucy",
          actor: "Mr. Tumnus, a frightened faun in the Witch's pay",
          originPlace: "tumnus-cave",
          consequencePlaces: ["lantern-waste"],
          quote: "QUOTE TODO",
          source: "The Lion, the Witch and the Wardrobe, ch. 2",
          changed: "One faun's change of heart sent Lucy safely back to the lamppost. Because she came home, all four children would one day come through the wardrobe.",
          order: 1,
          dependsOn: []
        },
        {
          id: "cordial",
          title: "Lucy's cordial heals the wounded",
          actor: "A small diamond bottle given to a young girl",
          originPlace: "beruna",
          consequencePlaces: [],   // single-location glow
          quote: "QUOTE TODO",
          source: "The Lion, the Witch and the Wardrobe",
          changed: "A few drops from a tiny bottle saved Edmund and many others wounded in the battle.",
          order: 2,
          dependsOn: []
        },
        {
          id: "mice",
          title: "The mice gnaw through Aslan's cords",
          actor: "Ordinary field mice at the Stone Table",
          originPlace: "stone-table",
          consequencePlaces: ["stone-table"],   // same place, centuries later (Aslan's How)
          quote: "QUOTE TODO",
          source: "The Lion, the Witch and the Wardrobe; Prince Caspian",
          changed: "Small creatures no one noticed loosened the cords on Aslan's body. Their descendants became Talking Mice, and centuries later, at the same place, Aslan restored Reepicheep's tail for their sake.",
          order: 3,
          dependsOn: []
        },
        {
          id: "lucy-sees",
          title: "Lucy alone sees Aslan",
          actor: "Lucy, the youngest, whom no one believes",
          originPlace: "lucy-gorge",
          consequencePlaces: ["stone-table"],
          quote: "QUOTE TODO",
          source: "Prince Caspian",
          changed: "Lucy's lonely faithfulness turned the others onto Aslan's path, which brought them to Caspian's struggling army at Aslan's How.",
          order: 4,
          dependsOn: []
        },
        {
          id: "shasta",
          title: "Shasta keeps running",
          actor: "Shasta, a fisherman's boy, alone and on foot",
          originPlace: "calormen-desert",
          consequencePlaces: ["anvard"],
          quote: "QUOTE TODO",
          source: "The Horse and His Boy",
          changed: "When the horses were spent, Shasta kept going on foot. He reached Archenland ahead of Rabadash's army, so Anvard was warned in time.",
          order: 5,
          dependsOn: []
        },
        {
          id: "puddleglum",
          title: "Puddleglum stamps out the enchanted fire",
          actor: "Puddleglum, a gloomy Marsh-wiggle",
          originPlace: "underland",
          consequencePlaces: ["cair-paravel"],
          quote: "QUOTE TODO",
          source: "The Silver Chair",
          changed: "With a bare foot in the fire, a Marsh-wiggle broke the enchantment, freeing Prince Rilian to come home to Narnia.",
          order: 6,
          dependsOn: []
        },
        {
          id: "reepicheep",
          title: "Reepicheep paddles on alone",
          actor: "Reepicheep, a Talking Mouse in a coracle",
          originPlace: "cair-paravel",
          consequencePlaces: ["utter-east"],
          quote: "QUOTE TODO",
          source: "The Voyage of the Dawn Treader",
          changed: "The smallest knight sailed to the very edge of the world and went on alone into Aslan's country, fulfilling the hope he had carried since he was a child.",
          order: 7,
          dependsOn: ["mice"]
        }
      ]
    },

    /* ======================================================================
       MY LIFE: a journey map, not geography.
       Stops are drawn in the order listed; the road winds through them.
       To add a stop: add a place here (with x, y), then point an entry at it.
       To move a stop: change its x, y. The road follows automatically.
       ====================================================================== */
    {
      id: "my-life",
      name: "My Life",
      viewBox: "0 0 1000 700",
      background: { src: "maps/my-life.svg", fit: "none", opacity: 1 },
      showRegionLabels: true,
      journeyPath: true,   // draw a winding road through the places, in order

      regions: [
        { text: "The Road So Far", x: 500, y: 70, kind: "region", size: 26 }
      ],

      places: [
        { id: "lawrence",   label: "Lawrence, KS",        x: 130, y: 470, labelSide: "t" },
        { id: "gilbert",    label: "Gilbert, AZ",         x: 300, y: 590, labelSide: "b" },
        { id: "provo",      label: "Provo, UT (BYU)",     x: 470, y: 340, labelSide: "t" },
        { id: "field-site", label: "Research field site", x: 690, y: 500, labelSide: "b" },
        { id: "today",      label: "Today",               x: 870, y: 210, labelSide: "t" }
      ],

      endings: [],

      entries: [
        {
          id: "life-1",
          title: "TODO: my small thing",
          actor: "TODO",
          originPlace: "lawrence",
          consequencePlaces: ["gilbert"],
          quote: "TODO",
          source: "",
          changed: "TODO",
          order: 1,
          dependsOn: [],
          pairsWith: "bilbo-pity"
        },
        {
          id: "life-2",
          title: "TODO: my small thing",
          actor: "TODO",
          originPlace: "gilbert",
          consequencePlaces: ["provo"],
          quote: "TODO",
          source: "",
          changed: "TODO",
          order: 2,
          dependsOn: [],
          pairsWith: "phial"
        },
        {
          id: "life-3",
          title: "TODO: my small thing",
          actor: "TODO",
          originPlace: "provo",
          consequencePlaces: ["field-site"],
          quote: "TODO",
          source: "",
          changed: "TODO",
          order: 3,
          dependsOn: [],
          pairsWith: "ents"
        },
        {
          id: "life-4",
          title: "TODO: my small thing",
          actor: "TODO",
          originPlace: "field-site",
          consequencePlaces: ["today"],
          quote: "TODO",
          source: "",
          changed: "TODO",
          order: 4,
          dependsOn: [],
          pairsWith: "shasta"
        },
        {
          id: "life-5",
          title: "TODO: my small thing",
          actor: "TODO",
          originPlace: "today",
          consequencePlaces: [],
          quote: "TODO",
          source: "",
          changed: "TODO",
          order: 5,
          dependsOn: [],
          pairsWith: "mice"
        }
      ]
    }
  ]
};
