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
                                 (for two passages use a list: ["first…", "second…"])
     source                      book + chapter
     changed                     1-3 sentences: what it changed
     order                       story-chronology number (for timeline + presentation)
     dependsOn                   entry ids this one needs (for "Remove it" mode)
     pairsWith                   (My Life only) id of a book entry
     note                        (optional) small extra line shown on the card
     without                     (optional) your own caption for Remove-it mode,
                                 e.g. "Without Bilbo's pity, the Ring is never destroyed."
                                 (if left out, a caption is written automatically)

   ENDINGS: the "great endings" that depend on small things.
     id, title, text (short description), place, dependsOn (entry ids),
     labelOffset (optional [dx, dy] for the ending's label; default [12, 20])
   ========================================================================== */

window.STORY_DATA = {
  settings: {
    title: "Small Beginnings, Great Endings",
    epigraph: "By small and simple things are great things brought to pass.",
    epigraphSource: "Alma 37:6",
    byline: "Blake Sanders · English 236 Final Project",   // shown under the title on the cover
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
        { id: "mount-doom",     label: "Mount Doom",           x: 790, y: 520, labelSide: "r", labelOffset: [8, -3] }
      ],

      endings: [
        {
          id: "ring-destroyed",
          title: "The Ring is destroyed",
          text: "On the brink of the Fire, the Ring went down into the Mountain, and Sauron's power was ended. Neither strength nor wisdom brought it there: mercy shown long before, and a gardener who would not put his master down.",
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
          quote: "Many that live deserve death. And some that die deserve life. Can you give it to them? Then do not be too eager to deal out death in judgement. For even the very wise cannot see all ends. … My heart tells me that [Gollum] has some part to play yet, for good or ill, before the end; and when that comes, the pity of Bilbo may rule the fate of many – yours not least.",
          source: "The Fellowship of the Ring, Book I, ch. 2, “The Shadow of the Past”, p.78",
          changed: "Because Bilbo held back his sword in the dark, Gollum lived to follow the Ring for decades. At the edge of the Fire, when Frodo could not let it go, it was Gollum who took it, and fell.",
          without: "Without Bilbo's pity, Gollum dies in the dark. No one is there at the Crack of Doom when Frodo cannot let go, and the Ring is never destroyed.",
          order: 1,
          dependsOn: []
        },
        {
          id: "barrow-blade",
          title: "Merry's blade from the Barrow-downs",
          actor: "An old dagger taken from a barrow, carried by a hobbit",
          originPlace: "barrow-downs",
          consequencePlaces: ["pelennor"],
          quote: [
            "For each of the hobbits he chose a dagger, long, leaf-shaped, and keen, of marvellous workmanship…",
            "Merry’s sword had stabbed him from behind, shearing through the black mantle, and passing up beneath the hauberk had pierced the sinew behind his mighty knee."
          ],
          source: "The Fellowship of the Ring, Book I, ch. 8, “Fog on the Barrow-downs”, p.190; The Return of the King, Book V, ch. 6, “The Battle of the Pelennor Fields”, p.1102",
          changed: "The forgotten blade, made long ago to fight the Witch-king's realm, let Merry's stab break the spell that held the Nazgûl lord together, so Éowyn's stroke could end him.",
          without: "Without an old dagger from a barrow, Merry's stab cannot break the Witch-king's spell, and Éowyn's stroke cannot end him.",
          order: 2,
          dependsOn: []
        },
        {
          id: "phial",
          title: "Galadriel's gift of the phial",
          actor: "A small glass holding the light of a star",
          originPlace: "lothlorien",
          consequencePlaces: ["cirith-ungol"],
          quote: [
            "‘In this phial,’ she said, ‘is caught the light of Eärendil’s star, set amid the waters of my fountain. It will shine still brighter when night is about you. May it be a light to you in dark places, when all other lights go out.’",
            "‘Master, master!’ cried Sam … ‘The Lady’s gift! The star-glass! A light to you in dark places, she said it was to be. The star-glass!’"
          ],
          source: "The Fellowship of the Ring, Book II, ch. 8, “Farewell to Lórien”, p.491; The Two Towers, Book IV, ch. 9, “Shelob's Lair”, p.942",
          changed: "In Shelob's lair, the little light drove back a darkness no sword could reach. It carried Frodo and Sam through the pass into Mordor.",
          without: "Without the phial, Frodo and Sam never get past Shelob. The Ring never enters Mordor, and Sam never carries Frodo up the mountain.",
          order: 3,
          dependsOn: []
        },
        {
          id: "box-of-earth",
          title: "A little box of earth for Sam",
          actor: "A plain grey box of garden soil and a single seed",
          originPlace: "lothlorien",
          consequencePlaces: ["shire"],
          quote: [
            "‘In this box there is earth from my orchard, and such blessing as Galadriel has still to bestow is upon it. It will not keep you on your road, nor defend you against any peril; but if you keep it and see your home again at last, then perhaps it may reward you.’",
            "It was indeed a mallorn, and it was the wonder of the neighbourhood. … Altogether 1420 in the Shire was a marvellous year."
          ],
          source: "The Fellowship of the Ring, Book II, ch. 8, “Farewell to Lórien”, p.489; The Return of the King, Book VI, ch. 9, “The Grey Havens”, p.1339",
          changed: "Sam's modest gift was enough to heal the scarred Shire: a golden tree in the Party Field and a year of plenty that people remembered for generations.",
          without: "Without a little box of earth, the Shire stays scarred: no golden mallorn, no year of plenty.",
          order: 4,
          dependsOn: []
        },
        {
          id: "brooch",
          title: "Pippin drops his elven brooch",
          actor: "Pippin, a captive hobbit, and a leaf-shaped clasp",
          originPlace: "rohan-plains",
          consequencePlaces: ["fangorn"],
          quote: [
            "He groped with his two tied hands at his throat, and unclasped the brooch of his cloak. Just as long arms and hard claws seized him, he let it fall. ‘There I suppose it will lie until the end of time,’ he thought. ‘I don’t know why I did it.’",
            "‘Not idly do the leaves of Lórien fall,’ said Aragorn. ‘This did not drop by chance: it was cast away as a token to any that might follow.’"
          ],
          source: "The Two Towers, Book III, ch. 3, “The Uruk-hai”, pp.587–588; ch. 2, “The Riders of Rohan”, pp.551–552",
          changed: "A tiny, deliberate act told Aragorn that Pippin was alive and thinking clearly, and kept the hunters following the trail toward Fangorn.",
          without: "Without a dropped brooch, Aragorn has no sign that Pippin is alive, and the hunters may never follow the trail to Fangorn.",
          order: 5,
          dependsOn: []
        },
        {
          id: "ents",
          title: "Merry and Pippin meet Treebeard",
          actor: "Two lost hobbits in an old forest",
          originPlace: "fangorn",
          consequencePlaces: ["orthanc"],
          quote: [
            "‘Of course, it is likely enough, my friends,’ he said slowly, ‘likely enough that we are going to our doom: the last march of the Ents. But if we stayed at home and did nothing, doom would find us anyway, sooner or later.’",
            "‘They were brought to Fangorn, and their coming was like the falling of small stones that starts an avalanche in the mountains.’"
          ],
          source: "The Two Towers, Book III, ch. 4, “Treebeard”, p.634; ch. 5, “The White Rider”, pp.646–649",
          changed: "Two small strangers stirred the slowest people in the world to act. The Ents marched on Isengard and broke Saruman's power.",
          without: "Without two lost hobbits in Fangorn, the Ents never march. Isengard stands, and the palantír never falls into the Company's hands.",
          order: 6,
          dependsOn: []   // intentionally independent of "brooch"
        },
        {
          id: "palantir",
          title: "Wormtongue hurls the palantír",
          actor: "Gríma Wormtongue, throwing in spite from Orthanc",
          originPlace: "orthanc",
          consequencePlaces: ["dol-baran", "black-gate"],
          quote: [
            "‘Strange are the turns of fortune! Often does hatred hurt itself! I guess that, even if we had entered in, we could have found few treasures in Orthanc more precious than the thing which Wormtongue threw down at us.’",
            "‘Now in the very hour of his great designs the heir of Isildur and the Sword are revealed; for I showed the blade re-forged to him.’"
          ],
          source: "The Two Towers, Book III, ch. 10, “The Voice of Saruman”, p.766; The Return of the King, Book V, ch. 2, “The Passing of the Grey Company”, p.1022",
          changed: "A stone thrown in spite fell into the Company's hands. Through it Aragorn showed himself to Sauron, helping draw the Eye toward the Black Gate and away from two hobbits crossing Mordor.",
          without: "Without a stone thrown in spite, Aragorn never shows himself to Sauron, and the Eye is not drawn away from two hobbits crossing Mordor.",
          order: 7,
          dependsOn: ["ents"]
        },
        {
          id: "rooster",
          title: "A cock crows at the broken gate",
          actor: "An ordinary farmyard rooster",
          originPlace: "minas-tirith",
          consequencePlaces: ["pelennor"],
          quote: "And in that very moment, away behind in some courtyard of the City, a cock crowed. Shrill and clear he crowed, recking nothing of wizardry or war, welcoming only the morning that in the sky far above the shadows of death was coming with the dawn.",
          source: "The Return of the King, Book V, ch. 4, “The Siege of Gondor”, p.1085",
          changed: "As the Witch-king stood in the ruined gate facing Gandalf, a common bird greeted the dawn. Morning had come, and with it the riders of Rohan.",
          without: "Without the cock crowing, nothing breaks the darkest moment at the gate. It is the first sign that morning, and Rohan, have come.",
          order: 8,
          dependsOn: []
        },
        {
          id: "ghan",
          title: "Ghân-buri-Ghân guides the Rohirrim",
          actor: "The chieftain of the Wild Men of the woods",
          originPlace: "druadan",
          consequencePlaces: ["pelennor"],
          quote: "‘Road is forgotten, but not by Wild Men. Over hill and behind hill it lies still under grass and tree, there behind Rimmon and down to Dîn, and back at the end to Horse-men’s road. Wild Men will show you that road.’",
          source: "The Return of the King, Book V, ch. 5, “The Ride of the Rohirrim”, p.1089",
          changed: "He led the host of Rohan around the enemy's road by a forgotten wagon-way, so they reached the battle unseen and in time.",
          without: "Without Ghân-buri-Ghân, the Rohirrim must fight their way down the road, and they reach Minas Tirith too late, if at all.",
          order: 9,
          dependsOn: []
        },
        {
          id: "faramir",
          title: "Faramir is saved from the pyre",
          actor: "Pippin and Beregond, a hobbit and a guard who disobey",
          originPlace: "minas-tirith",
          consequencePlaces: [],   // single-location glow
          quote: "‘But Faramir!’ cried Pippin. ‘He is not dead, and they will burn him alive, if someone does not stop them.’",
          source: "The Return of the King, Book V, ch. 7, “The Pyre of Denethor”, p.1113",
          changed: "Faramir lived to be healed by the King, to serve as Steward, and to marry Éowyn.",
          without: "Without Pippin's warning and Beregond's courage, Faramir burns on his father's pyre: no Steward, no healing, no marriage to Éowyn.",
          order: 10,
          dependsOn: []
        },
        {
          id: "sam-carries",
          title: "Sam carries Frodo up the mountain",
          actor: "Samwise Gamgee, a gardener",
          originPlace: "cirith-ungol",
          consequencePlaces: ["mount-doom"],
          quote: "‘Come, Mr. Frodo!’ he cried. ‘I can’t carry it for you, but I can carry you and it as well. So up you get!’",
          source: "The Return of the King, Book VI, ch. 3, “Mount Doom”, p.1230",
          changed: "When Frodo could go no farther, Sam lifted him and climbed. Without that last stubborn kindness, the Quest would have ended on the mountainside.",
          without: "Without Sam carrying Frodo, the Quest ends on the mountainside, and the Ring is never destroyed.",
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

      // Layout follows the geography the books describe (not the published map):
      // the Great River falls from the Western Wild at Caldron Pool, runs past the
      // Lantern Waste, Beaversdam and the Fords of Beruna, and meets the sea at Cair
      // Paravel. The Rush runs north through its gorge to the Great River; Aslan's How
      // stands in the Great Woods to the south. The Shribble is the northern border,
      // with Ettinsmoor, the giants' gorge and the Ruined City beyond. Southern
      // mountains (Stormness Head) divide Narnia from Archenland; the Winding Arrow
      // divides Archenland from the Great Desert and the road to Tashbaan.
      regions: [
        { text: "Narnia",           x: 470, y: 222, kind: "region", size: 30 },
        { text: "Western Wild",     x: 34,  y: 330, kind: "range",  size: 12, rotate: -90 },
        { text: "Telmar",           x: 44,  y: 430, kind: "range",  size: 11 },
        { text: "Caldron Pool",     x: 150, y: 290, kind: "water",  size: 11 },
        { text: "River Shribble",   x: 330, y: 141, kind: "water",  size: 12, rotate: -3 },
        { text: "The Great River",  x: 690, y: 322, kind: "water",  size: 14, rotate: -3 },
        { text: "River Rush",       x: 583, y: 448, kind: "water",  size: 11, rotate: -78 },
        { text: "Glasswater",       x: 784, y: 350, kind: "water",  size: 11 },
        { text: "Great Woods",      x: 720, y: 448, kind: "range",  size: 11 },
        { text: "Stormness Head",   x: 545, y: 520, kind: "range",  size: 10 },
        { text: "Archenland",       x: 680, y: 568, kind: "region", size: 20 },
        { text: "Winding Arrow",    x: 700, y: 608, kind: "water",  size: 12, rotate: -2 },
        { text: "Calormen",         x: 230, y: 668, kind: "region", size: 20 },
        { text: "To Tashbaan",      x: 420, y: 640, kind: "range",  size: 10 },
        { text: "Eastern Ocean",    x: 940, y: 470, kind: "water",  size: 16, rotate: 90 }
      ],

      places: [
        { id: "lantern-waste",  label: "Lantern Waste & lamppost",   x: 215, y: 245, labelSide: "t" },
        { id: "tumnus-cave",    label: "Tumnus's cave",              x: 262, y: 282, labelSide: "b" },
        { id: "beavers-dam",    label: "Beaversdam",                 x: 360, y: 322, labelSide: "t" },
        { id: "beruna",         label: "Fords of Beruna",            x: 470, y: 333, labelSide: "b" },
        { id: "stone-table",    label: "Stone Table / Aslan's How",  x: 520, y: 405, labelSide: "b" },
        { id: "lucy-gorge",     label: "Gorge of the Rush",          x: 592, y: 392, labelSide: "r" },
        { id: "cair-paravel",   label: "Cair Paravel",               x: 850, y: 298, labelSide: "l" },
        { id: "ettinsmoor",     label: "Ettinsmoor",                 x: 480, y: 112, labelSide: "b" },
        { id: "underland",      label: "Ruined City (to Underland)", x: 560, y: 58,  labelSide: "r" },
        { id: "anvard",         label: "Anvard",                     x: 470, y: 560, labelSide: "b" },
        { id: "calormen-desert",label: "The Great Desert",           x: 520, y: 655, labelSide: "r" },
        { id: "utter-east",     label: "To the Utter East",          x: 965, y: 240, labelSide: "t", labelOffset: [-48, -4] }
      ],

      endings: [],

      entries: [
        {
          id: "frank",
          title: "A London cabby becomes Narnia's first King",
          actor: "Frank, a cab driver from London",
          originPlace: "lantern-waste",
          consequencePlaces: [],   // single-location glow (the creation)
          quote: [
            "“My children,” said Aslan, fixing his eyes on both of them, “you are to be the first King and Queen of Narnia.” … “Begging your pardon, sir,” he said, “and thanking you very much I’m sure (which my Missus does the same) but I ain’t no sort of chap for a job like that. I never ’ad much eddycation, you see.”",
            "“Rise up King and Queen of Narnia, father and mother of many kings that shall be in Narnia and the Isles and Archenland. Be just and merciful and brave. The blessing is upon you.”"
          ],
          source: "The Magician's Nephew, ch. 11, “Digory and His Uncle Are Both in Trouble”, p.163; ch. 14, “The Planting of the Tree”, p.190",
          changed: "An ordinary working man, honest and kind, was crowned the first King of Narnia, and the royal line of Archenland came down from his family.",
          without: "Without an honest cabby, Narnia has no first King, and Archenland has no royal line.",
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
          quote: "“Of course I will,” said the Faun. “Of course I’ve got to. I see that now. I hadn’t known what Humans were like before I met you. Of course I can’t give you up to the Witch; not now that I know you.”",
          source: "The Lion, the Witch and the Wardrobe, ch. 2, “What Lucy Found There”, p.9",
          changed: "One faun's change of heart sent Lucy safely back to the lamppost. Because she came home, all four children would one day come through the wardrobe.",
          without: "Without Tumnus's change of heart, Lucy is handed to the Witch, and the wardrobe never brings the four children to Narnia.",
          order: 1,
          dependsOn: []
        },
        {
          id: "cordial",
          title: "Lucy's cordial heals the wounded",
          actor: "A small diamond bottle given to a young girl",
          originPlace: "beruna",
          consequencePlaces: [],   // single-location glow
          quote: [
            "“In this bottle,” he said, “there is cordial made of the juice of one of the fire-flowers that grow in the mountains of the sun. If you or any of your friends is hurt, a few drops of this restore them.”",
            "Her hands trembled so much that she could hardly undo the stopper, but she managed it in the end and poured a few drops into her brother’s mouth."
          ],
          source: "The Lion, the Witch and the Wardrobe, ch. 10, “The Spell Begins to Break”, p.58; ch. 17, “The Hunting of the White Stag”, p.96",
          changed: "A few drops from a tiny bottle saved Edmund and many others wounded in the battle.",
          without: "Without the cordial, Edmund and many others die of their wounds after the battle.",
          order: 2,
          dependsOn: []
        },
        {
          id: "mice",
          title: "The mice gnaw through Aslan's cords",
          actor: "Ordinary field mice at the Stone Table",
          originPlace: "stone-table",
          consequencePlaces: ["stone-table"],   // same place, centuries later (Aslan's How)
          quote: [
            "“They’re nibbling away at the cords!” … They could see the mice nibbling away; dozens and dozens, even hundreds, of little field mice. And at last, one by one, the ropes were all gnawed through.",
            "“Not for the sake of your dignity, Reepicheep, but for the love that is between you and your people, and still more for the kindness your people showed me long ago when you ate away the cords that bound me on the Stone Table (and it was then, though you have long forgotten it, that you began to be Talking Mice), you shall have your tail again.”"
          ],
          source: "The Lion, the Witch and the Wardrobe, ch. 15, “Deeper Magic from Before the Dawn of Time”, p.85; Prince Caspian, ch. 15, “Aslan Makes a Door in the Air”, p.112",
          changed: "Small creatures no one noticed loosened the cords on Aslan's body. Their descendants became Talking Mice, and centuries later, at the same place, Aslan restored Reepicheep's tail for their sake.",
          without: "Without the mice, no Talking Mice are ever made, and there is no Reepicheep to sail to the end of the world.",
          order: 3,
          dependsOn: []
        },
        {
          id: "lucy-sees",
          title: "Lucy alone sees Aslan",
          actor: "Lucy, the youngest, whom no one believes",
          originPlace: "lucy-gorge",
          consequencePlaces: ["stone-table"],
          quote: [
            "“Where did you think you saw him?” asked Susan. “Don’t talk like a grown-up,” said Lucy, stamping her foot. “I didn’t think I saw him. I saw him.”",
            "“Go and wake the others and tell them to follow. If they will not, then you at least must follow me alone.”"
          ],
          source: "Prince Caspian, ch. 9, “What Lucy Saw”, p.66; ch. 10, “The Return of the Lion”, p.76",
          changed: "Lucy's lonely faithfulness turned the others onto Aslan's path, which brought them to Caspian's struggling army at Aslan's How.",
          without: "Without Lucy's faithfulness, the others stay on the wrong path, and Caspian's army at Aslan's How waits for help that never comes.",
          order: 4,
          dependsOn: []
        },
        {
          id: "shasta",
          title: "Shasta keeps running",
          actor: "Shasta, a fisherman's boy, alone and on foot",
          originPlace: "calormen-desert",
          consequencePlaces: ["anvard"],
          quote: "Shasta’s heart fainted at these words for he felt he had no strength left. … He had not yet learned that if you do one good deed your reward usually is to be set to do another and harder and better one. But all he said out loud was: “Where is the King?”",
          source: "The Horse and His Boy, ch. 10, “The Hermit of the Southern March”, p.79",
          changed: "When the horses were spent, Shasta kept going on foot. He reached Archenland ahead of Rabadash's army, so Anvard was warned in time.",
          without: "Without Shasta running on, no warning reaches Anvard, and Rabadash's army takes Archenland by surprise.",
          order: 5,
          dependsOn: []
        },
        {
          id: "puddleglum",
          title: "Puddleglum stamps out the enchanted fire",
          actor: "Puddleglum, a gloomy Marsh-wiggle",
          originPlace: "underland",
          consequencePlaces: ["cair-paravel"],
          quote: [
            "With his bare foot he stamped on the fire, grinding a large part of it into ashes on the flat hearth.",
            "“I’m on Aslan’s side even if there isn’t any Aslan to lead it. I’m going to live as like a Narnian as I can even if there isn’t any Narnia.”"
          ],
          source: "The Silver Chair, ch. 12, “The Queen of Underland”, pp.97–98",
          changed: "With a bare foot in the fire, a Marsh-wiggle broke the enchantment, freeing Prince Rilian to come home to Narnia.",
          without: "Without a Marsh-wiggle's bare foot in the fire, the enchantment holds, and Prince Rilian never comes home.",
          order: 6,
          dependsOn: []
        },
        {
          id: "reepicheep",
          title: "Reepicheep paddles on alone",
          actor: "Reepicheep, a Talking Mouse in a coracle",
          originPlace: "cair-paravel",
          consequencePlaces: ["utter-east"],
          quote: [
            "“Where sky and water meet, / Where the waves grow sweet, / Doubt not, Reepicheep, / To find all you seek, / There is the utter East.”",
            "The coracle went more and more quickly, and beautifully it rushed up the wave’s side. For one split second they saw its shape and Reepicheep’s on the very top. Then it vanished, and since that moment no one can truly claim to have seen Reepicheep the Mouse."
          ],
          source: "The Voyage of the Dawn Treader, ch. 2, “On Board the Dawn Treader”, p.10; ch. 16, “The Very End of the World”, p.136",
          changed: "The smallest knight sailed to the very edge of the world and went on alone into Aslan's country, fulfilling the hope he had carried since he was a child.",
          without: "Without Reepicheep, no one sails on alone past the end of the world into Aslan's country.",
          order: 7,
          dependsOn: ["mice"]
        }
      ]
    },

    /* ======================================================================
       MY LIFE: the western United States, California to Kansas.
       Stops are drawn in the order listed; the road winds through them.

       Places here can use REAL COORDINATES: give lat/lon instead of x/y
       (look up any town: e.g. search "Provo Utah latitude longitude").
       Longitude is negative in the US. The map covers roughly
       lat 30.7 to 47.8 and lon -125.5 to -94.0.

       To add a stop: add a place (lat, lon), then point an entry at it.
       To move a stop: change its lat/lon. The road follows automatically.
       ====================================================================== */
    {
      id: "my-life",
      name: "My Life",
      viewBox: "0 0 1000 700",
      background: { src: "maps/my-life.svg", fit: "none", opacity: 1 },
      // Matches the drawn background; change only if you swap in your own map image.
      projection: { west: -125.5, east: -94.0, north: 47.8, south: 30.66 },
      showRegionLabels: true,
      // The winding road, in order (place ids; a place may appear twice).
      // Set to true to follow the places list instead, or false for no road.
      journeyPath: ["lawrence", "gilbert", "provo", "tetonia", "idaho-falls", "terreton", "folsom", "provo", "dallas", "provo"],

      // Region labels may also use lat/lon.
      regions: [
        { text: "The Road So Far", x: 135, y: 668, kind: "region", size: 16 },
        { text: "Pacific Ocean",   x: 110, y: 560, kind: "water",  size: 18, rotate: 55 },
        { text: "Washington",   lat: 47.0, lon: -119.6, kind: "state", size: 13 },
        { text: "Oregon",       lat: 43.9, lon: -120.6, kind: "state", size: 15 },
        { text: "California",   lat: 37.0, lon: -119.9, kind: "state", size: 15, rotate: -40 },
        { text: "Nevada",       lat: 39.6, lon: -116.9, kind: "state", size: 15 },
        { text: "Idaho",        lat: 43.4, lon: -114.4, kind: "state", size: 13 },
        { text: "Montana",      lat: 47.0, lon: -108.5, kind: "state", size: 15 },
        { text: "Wyoming",      lat: 43.0, lon: -107.6, kind: "state", size: 15 },
        { text: "Utah",         lat: 38.7, lon: -112.6, kind: "state", size: 15 },
        { text: "Colorado",     lat: 39.0, lon: -104.4, kind: "state", size: 15 },
        { text: "Arizona",      lat: 34.6, lon: -112.2, kind: "state", size: 15 },
        { text: "New Mexico",   lat: 34.4, lon: -105.9, kind: "state", size: 15 },
        { text: "Kansas",       lat: 38.5, lon: -98.6,  kind: "state", size: 15 },
        { text: "Nebraska",     lat: 41.6, lon: -99.8,  kind: "state", size: 15 },
        { text: "South Dakota", lat: 44.5, lon: -100.0, kind: "state", size: 13 },
        { text: "North Dakota", lat: 47.0, lon: -100.4, kind: "state", size: 13 },
        { text: "Oklahoma",     lat: 35.5, lon: -97.4,  kind: "state", size: 13 },
        { text: "Texas",        lat: 31.8, lon: -100.0, kind: "state", size: 15 },
        { text: "Mexico",       lat: 31.7, lon: -115.7, kind: "state", size: 11 }
      ],

      places: [
        { id: "lawrence",     label: "Lawrence, KS",     lat: 38.97, lon: -95.24,  labelSide: "t", labelOffset: [-6, -8] },
        { id: "gilbert",      label: "Gilbert, AZ",      lat: 33.35, lon: -111.79, labelSide: "b", labelOffset: [0, 8] },
        { id: "provo",        label: "Provo, UT (BYU)",  lat: 40.23, lon: -111.66, labelSide: "b", labelOffset: [40, 10] },
        { id: "idaho-falls",  label: "Idaho Falls, ID",  lat: 43.49, lon: -112.03, labelSide: "b", labelOffset: [0, 8] },
        { id: "tetonia",      label: "Tetonia, ID",      lat: 43.81, lon: -111.16, labelSide: "r", labelOffset: [4, -4] },
        // Terreton is drawn a little northwest of its true spot (43.84, -112.42)
        // so its pin does not sit on top of Idaho Falls at this scale.
        { id: "terreton",     label: "Terreton, ID",     lat: 44.2,  lon: -113.0,  labelSide: "t", labelOffset: [0, -6] },
        { id: "dallas",       label: "Dallas, TX",       lat: 32.78, lon: -96.80,  labelSide: "l", labelOffset: [-10, 0] },
        { id: "folsom",       label: "Folsom, CA",       lat: 38.68, lon: -121.18, labelSide: "l", labelOffset: [-8, 0] }
      ],

      endings: [],

      entries: [
        {
          id: "life-lawrence",
          title: "Good friends in my Shire",
          actor: "Friends from Lawrence who have stuck with me",
          when: "2017–2021",
          originPlace: "lawrence",
          consequencePlaces: [],   // glows in place
          quote: "",
          source: "",
          changed: "The friends I made in Lawrence have stayed with me ever since; this past summer I was a groomsman at one of their weddings. Lawrence also gave me a foundation in good studying and engineering. It was my Shire.",
          without: "Without the friends I made in Lawrence, I lose my Shire: the friendships that have lasted to this day, and the foundation I built in studying and engineering.",
          order: 1,
          dependsOn: [],
          pairsWith: "box-of-earth"
        },
        {
          id: "life-graduate",
          title: "One last credit and one signature",
          actor: "My job and my high school principal",
          when: "2021",
          originPlace: "gilbert",
          consequencePlaces: ["provo"],
          quote: "",
          source: "",
          changed: "My job gave me the last class credit I needed, and the principal signed off. Without either, I couldn't have graduated a year early. I started at BYU at 17, met some of my best friends, and my whole career trajectory changed.",
          without: "Without one last credit and one signature, I don't graduate early or start at BYU at 17, and I never meet Nils.",
          order: 2,
          dependsOn: [],
          pairsWith: "brooch"
        },
        {
          id: "life-nils",
          title: "Going out to play volleyball",
          actor: "Nils, a stranger on the volleyball court",
          when: "2021",
          originPlace: "provo",
          consequencePlaces: [],   // glows in place
          quote: "",
          source: "",
          changed: "On my first day moving into the dorms, I went out to play volleyball and met Nils. He has been my roommate and close friend ever since, and he has helped me through the tough parts of my time at BYU.",
          without: "Without a volleyball game on move-in day, I never meet Nils, my roommate and close friend through all of BYU.",
          order: 3,
          dependsOn: ["life-graduate"],
          pairsWith: "ents"
        },
        {
          id: "life-wedding",
          title: "A member helps plan a wedding",
          actor: "A member of the ward and two of our friends",
          when: "2022",
          originPlace: "tetonia",
          consequencePlaces: [],   // glows in place
          quote: "",
          source: "",
          changed: "A member stepped in to help plan a wedding for two of our friends, which made it possible for them to be baptized.",
          without: "Without a member stepping in to help plan a wedding, two of our friends are never baptized.",
          order: 4,
          dependsOn: [],
          pairsWith: "cordial"
        },
        {
          id: "life-doors",
          title: "Knocking a few more doors",
          actor: "Jesús and José, two men from Venezuela",
          when: "2023",
          originPlace: "idaho-falls",
          consequencePlaces: [],   // glows in place
          quote: "",
          source: "",
          changed: "One night we decided to knock a few more doors in an apartment complex where we hadn't had any success, and we met Jesús and José. They accepted the gospel and were baptized, and their whole lives changed.",
          without: "Without a few more doors that night, we never meet Jesús and José, and their lives never change the way they did.",
          order: 5,
          dependsOn: [],
          pairsWith: "shasta"
        },
        {
          id: "life-transfer",
          title: "Another companionship's car crash",
          actor: "Elder Lima, a new missionary from Guatemala",
          when: "2024",
          originPlace: "terreton",
          consequencePlaces: [],   // glows in place
          quote: "",
          source: "",
          changed: "When another companionship crashed a car and lost their driving privileges, I got an emergency transfer to Terreton and trained Elder Lima. Those became some of the best and most transformational months of my mission.",
          without: "Without another companionship's car crash, I'm never transferred to Terreton and never train Elder Lima.",
          order: 6,
          dependsOn: [],
          pairsWith: "palantir"
        },
        {
          id: "life-ta-lab",
          title: "A tip in the TA lab",
          actor: "A senior in the engineering TA lab",
          when: "2025",
          originPlace: "provo",
          consequencePlaces: ["dallas"],
          quote: "",
          source: "",
          changed: "As a junior, I was doing homework in the TA lab when a senior told me about his internship at Texas Instruments and the career fair where every intern first gets an interview, and he helped me prepare. The next summer I was at TI in Dallas, making good money and growing a lot, far from friends and family.",
          without: "Without a tip in the TA lab, I never get the TI internship, and the lonely summer in Dallas never happens.",
          order: 7,
          dependsOn: [],
          pairsWith: "ghan"
        },
        {
          id: "life-dallas",
          title: "A lonely summer",
          actor: "An apartment alone in Dallas",
          when: "Summer 2026",
          originPlace: "dallas",
          consequencePlaces: ["provo"],
          quote: "",
          source: "",
          changed: "Living alone without friends was harder than I expected. It gave me a new appreciation for good relationships, changed how I'm spending my last year at BYU, and is shaping where I go to grad school and what field I go into.",
          without: "Without a lonely summer in Dallas, I miss the lesson about relationships that is shaping my last year at BYU and what comes next.",
          order: 8,
          dependsOn: ["life-ta-lab"],
          pairsWith: "reepicheep"
        },
        {
          id: "life-folsom",
          title: "Coming home between semesters",
          actor: "My family",
          when: "2024–2026",
          originPlace: "folsom",
          consequencePlaces: ["provo"],
          quote: "",
          source: "",
          changed: "Folsom has always been a great place to come home to on school breaks. My family helps me keep perspective, recharge, and get ready for the next semester.",
          without: "Without home in Folsom, I go into each semester without my family's perspective and rest.",
          note: "Still unfolding: a simple conversation at church in 2026 with a leader at a company in Folsom might lead to a job after graduation. We'll see.",
          order: 9,
          dependsOn: [],
          pairsWith: "sam-carries"
        }
      ]
    }
  ]
};
