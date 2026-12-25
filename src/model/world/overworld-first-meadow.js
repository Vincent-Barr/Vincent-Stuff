// Longer conversations for the NPCs below. STORY_BACK is also used on the ashen peak.
// Story topics: a menu page (id "ask") and the pages its choices go to. NPCs that use them say a
// greeting first, then the menu; on later talks this run they go straight to the menu.
const STORY_BACK = [
  { label: "Ask something else", goto: "ask" },
  { label: "Goodbye", action: "end" }
];
const STORY_WANDERER_TOPICS = [
  {
    id: "ask",
    text: "There used to be more people here, but they got driven off.",
    choices: [
      { label: "What happened here?", goto: "what" },
      { label: "Any advice?", goto: "advice" },
      { label: "Goodbye", action: "end" }
    ]
  },
  {
    id: "what",
    text: "Whatever happened here, it was probably the work of Lord Hat. That guy really sucks.",
    choices: STORY_BACK
  },
  {
    id: "advice",
    text: "Monsters hit harder than they look, so keep moving. And talk to people. Everyone here knows a piece of it.",
    choices: STORY_BACK
  }
];
const STORY_MAGE_TOPICS = [
  {
    id: "ask",
    text: "What would you like to know?",
    choices: [
      { label: "Who is Aldric?", goto: "aldric" },
      { label: "What are the dungeons?", goto: "seals" },
      { label: "Why send me?", goto: "why" },
      { label: "Goodbye", action: "end" }
    ]
  },
  {
    id: "aldric",
    text: [
      "My last student. Fire came to him like breathing. When his sister Maren fell ill, he swore no spell would be beyond him.",
      "She died anyway. He climbed the peak with every book I owned on death. The glow you see at night is him, still trying."
    ],
    choices: STORY_BACK
  },
  {
    id: "seals",
    text: [
      "I sealed him in behind three wards: the cellars, the crypt and the vault. Every monster down there is one of his spells leaking through.",
      "Break all three and you will reach him. Fire, ice or mind, a steady hand beats a strong spell."
    ],
    choices: STORY_BACK
  },
  {
    id: "why",
    text: "Because I am too old, and because I could not do it myself. He was like a son to me. You walked in asking. That is enough.",
    choices: STORY_BACK
  }
];
const STORY_ELDER_TOPICS = [
  {
    id: "ask",
    text: "Ask, and I will answer what I can.",
    choices: [
      { label: "Tell me about Thornvale", goto: "village" },
      { label: "Tell me about the dungeons", goto: "dungeons" },
      { label: "Any advice for the road?", goto: "advice" },
      { label: "May I see your Bestiary?", action: "bestiary" },
      { label: "Goodbye", action: "end" }
    ]
  },
  {
    id: "village",
    text: "Thornvale was a mage town once. Students came from three valleys to learn from the old Mage. Now it is three families and a trader.",
    choices: STORY_BACK
  },
  {
    id: "dungeons",
    text: "The cellars were dug for wine. The crypt holds our dead. The vault Aldric built himself, with the Smith's iron. Each is worse than the last.",
    choices: STORY_BACK
  },
  {
    id: "advice",
    text: "Keep your distance from skeletons and watch for swift bats. And when you meet the boy, remember he was one of us.",
    choices: STORY_BACK
  }
];

// The first overworld, where the run starts. See overworld-map.js for what a template holds and the legend for drawing one.
const OVERWORLD_FIRST_MEADOW = {
  name: "first-meadow",
  theme: "meadow",
  rows: [
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################",
    "###########################################..............###########################################",
    "#######################################......................#######################################",
    "###################################..........xxxxxxxxxx..........###################################",
    "#################################............xxxxxxxxxx............#################################",
    "###############################..............xxxxxxxxxx..............###############################",
    "#############################................xxxxxxxxxx......xx........#############################",
    "###########################..................xxxxDDxxxx......xx..........###########################",
    "#########################....................xxxxDDxxxx....................#########################",
    "########################....................................................########################",
    "#######################...................................x..................#######################",
    "#####################..........................................xxx.............#####################",
    "####################.....................x.....................xxx....x...x.....####################",
    "###################.............xxx..............................................###################",
    "##################...........xx.xxx.......................xx.........xx...........##################",
    "#################............xx.........xxx...............xx.....xx..xx............#################",
    "################........................xxx...............xx.....xx..xx.............################",
    "################......x...x...xx........xxx......................xx.................################",
    "###############...............xx.....xx.......................................xxx....###############",
    "##############................xx.....xx.........................x.............xxx.....##############",
    "#############..........x..xxx...........xxx............................................#############",
    "#############.............xxx...........xxx........................xxx...x.............#############",
    "############......................x......................x.........xxx.......xxx........############",
    "############..............................xxxx.....................xxx.......xxx........############",
    "###########......x..xx....xx.........xx...xxxx...............................xxx.x.......###########",
    "###########.........xx.xx.xx.........xx.................hhhhhhh..........................###########",
    "##########.............xx.xx..............xx............hhhhhhh.............x.............##########",
    "##########.....xxxx.................x.....xx............hhhhhhh...........................##########",
    "#########......xxxx.xxx................xx.xx............hhhhhhh.....x...........xxx........#########",
    "#########...........xxx............xx..xx.....xx........hh33hhh..........xxxx...xxx........#########",
    "########.....x......xxx............xx.........xx.....................x...xxxx...............########",
    "########.....................x.xx.......................................................x...########",
    "########....xx..........xxx....xx..x......x.........................x.......................########",
    "########....xx........x.xxx.................................................................########",
    "#######.....xx.xxx.............xxxx..................................xxx..xxx................#######",
    "#######........xxx.............xxxx..........xx......................xxx..xxx................#######",
    "#######........xxx...x..............xxxx.....xx......................xxx.....................#######",
    "#######....................xx.......xxxx.x...................................................#######",
    "######...................x.xx................................x........xx......................######",
    "######..........x..............................................xxx....xx..xxx...x.........x...######",
    "######.....xxx....xxx..xxxx.............x......................xxx....xx..xxx.................######",
    "######.....xxx....xxx..xxxx.........xxx........................xxx................x...........######",
    "######.....xxx....xxx...............xxx......xxx..............................................######",
    "######.......................................xxx...........................x..................######",
    "######...............xxx...........................................................x..........######",
    "######...............xxx......hhhhhhh..........................hhhhhhh.........xx......xx.....######",
    "######...............xxx......hhhhhhh..x....x..................hhhhhhh.........xx......xx.....######",
    "######.......xxx.x............hhhhhhh.......................x..hhhhhhh.................xx.....######",
    "######.......xxx...x..xx.x....hhhhhhh..........................hhhhhhh............x...........######",
    "######................xx......hh11hhh..........................hh22hhh........................######",
    "######............x..............................................................xx...........######",
    "######....x..............x.......................................................xx..xx.......######",
    "#######..............................................................................xx......#######",
    "#######......................................................................................#######",
    "#######.........x.xxx............................................................x...........#######",
    "#######.....x.....xxx....................x........@..........................................#######",
    "########..........xxx....................................................xxx................########",
    "########...................xxx...xx........................xx............xxx................########",
    "########...x..........x....xxx...xx...xxxx.................xx..........x.xxx......x...xx....########",
    "########...................xxx...xx...xxxx....................................x.......xx....########",
    "#########.......x..xxx....................................x.............xxx......xxx..xx...#########",
    "#########..........xxx..................................................xxx......xxx.......#########",
    "##########...............xxx.......xxx.............xx...x.........xxxx....................##########",
    "##########.............x.xxx.......xxx.............xx.............xxxx............xxx.....##########",
    "###########..................x........................x........................x..xxx....###########",
    "###########.................................xxx...............x.....x.............xxx....###########",
    "############........xx........xx............xxx......xxxx..xx...............xx..........############",
    "############.....xx.xx........xx.......xx.........xx.xxxx..xx...............xx....x.....############",
    "#############....xx.xx..............x..xx.........xx...........xxx...xxx...............#############",
    "#############....xx.....xx.x...........xx..............x.......xxx...xxx..xxx..........#############",
    "##############..........xx...........................................xxx..xxx.........##############",
    "###############..................xx..............x...xxx..................xxx........###############",
    "################.....xxxx........xx.xx...............xxx...........xxx..............################",
    "################.....xxxx...xxx.....xx............x...........x....xxx..............################",
    "#################...........xxx...........xxx.......xxx............xxx.............#################",
    "##################..........xxx...........xxx.......xxx................xxx........##################",
    "###################..............................xx....................xxx.......###################",
    "####################.....................xxx.....xx..xxx........................####################",
    "#####################..........xxxx......xxx.....xx..xxx..........x............#####################",
    "#######################........xxxx..........................................#######################",
    "########################...................................xxx....xxx.......########################",
    "#########################...................xxx............xxx....xxx......#########################",
    "###########################.................xxx.......xx...xxx...........###########################",
    "#############################...............xxx.xx....xx...............#############################",
    "###############################.................xx...................###############################",
    "#################################..................................#################################",
    "###################################..............................###################################",
    "#######################################......................#######################################",
    "###########################################..............###########################################",
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################",
    "####################################################################################################"
  ],
  npcs: [
    { name: "Mentor", col: 54, row: 60,
      dialogue: {
        first: [
          "Hello there. I'm a mentor, and I'm cool.",
          "You will gain Thrills when you defeat enemies in the dungeon, and later on, solve puzzles and complete side quests.",
          "And then, you can use those Thrills by talking to me or other NPCs who can help you improve your skills and gear."
        ],
        repeat: [
          "Welcome back. Are you prepared to make your skills more skillful?"
        ]
      },
      skillStation: true },
    { name: "Keeper", col: 54, row: 68, dialogue: ["..."], checkpoint: true },
    { name: "Tinkerer", col: 54, row: 64,
      dialogue: {
        first: [
          "Oh! A customer! I fix things, and I make them better.",
          "Bring me your weapons and your gear, and some Thrills, and I will make them suck less."
        ],
        repeat: [
          "Got something that needs tinkering?"
        ]
      },
      gearStation: true },
    { name: "Wanderer", wander: true, col: 46, row: 58,
      dialogue: {
        first: [
          "I'm just a rambling kind of guy. Rambling, rambling, rambling.",
          ...STORY_WANDERER_TOPICS
        ],
        repeat: STORY_WANDERER_TOPICS
      } },
    { name: "Gardener", wander: true, col: 38, row: 58,
      dialogue: {
        first: [
          "These trees are too damn slow! If only Annette were here, she'd know what to do.",
          "I need to find a way to make them grow faster, or else this garden will never flourish."
        ],
        repeat: [
          ""
        ]
      } },
    { name: "Scout", col: 52, row: 22,
      dialogue: {
        first: [
          "I have watched that cave all week. Strange noises come out of it at night.",
          "Then again, strange noises come out of it during the day as well.",
          {
            id: "ask",
            text: "My big ol' brother Bram went ahead to the peak to fight whatever is up there. If you get that far, will you look for him?",
            choices: [
              { label: "I will find him!", goto: "yes" },
              { label: "Why did he go alone?", goto: "why" }
            ]
          },
          {
            id: "why",
            text: "He thought he'd be able to deflect the blows against his big fat belly, but I doubt it will go that way.",
            choices: [
              { label: "Ha ha, I will find him!", goto: "yes" }
            ]
          },
          {
            id: "yes",
            text: "Good! He has a red scarf and talks too much. You'll recognize him easily."
          }
        ],
        repeat: [
          "Still can't find Bram?"
        ]
      } }
  ],
  houses: [
    {
      id: "1",
      name: "Mage's Cottage",
      rows: [
        "##############",
        "#............#",
        "#.xxx....xx..#",
        "#............#",
        "#............#",
        "#....xx......#",
        "#............#",
        "#............#",
        "#............#",
        "######++######"
      ],
      npcs: [
        { name: "Mage", col: 8, row: 4,
          dialogue: {
            first: [
              "Hello, hello. I'm a mage, and I once went on a quest.",
              ...STORY_MAGE_TOPICS
            ],
            repeat: STORY_MAGE_TOPICS
          } }
      ]
    },
    {
      id: "2",
      name: "Trader's Shop",
      rows: [
        "################",
        "#..............#",
        "#.xxxxxxxxxx...#",
        "#..............#",
        "#..............#",
        "#..............#",
        "#..xx....xx....#",
        "#..............#",
        "#..............#",
        "#######++#######"
      ],
      npcs: [
        { name: "Trader", col: 6, row: 3,
          dialogue: {
            first: [
              "Welcome! I only have stuff that's somewhat cool, unfortunately.",
              "There's cool stuff later on, though. On a side note, I may need to work on my advertising skills."
            ],
            repeat: [
              "Wassup?"
            ]
          },
          shop: {
            stock: [
              { item: "Bomb", quantity: 6 },
              { item: "HealthPotion", quantity: 5 },
              { item: "NormalPotion", quantity: 5 },
              { item: "ApprenticeHood" },
              { item: "ApprenticeRobe" },
              { item: "ApprenticeTrousers" }
            ]
          } },
        { name: "Customer", col: 11, row: 7,
          dialogue: [
            "I have been waiting here all morning.",
            "The trader says the shipments get stuck near the cave.",
            "Not in the cave, near the cave. I wonder why that is..."
          ] }
      ]
    },
    {
      id: "3",
      name: "Elder's Hut",
      rows: [
        "############",
        "#..........#",
        "#.xx....xx.#",
        "#..........#",
        "#..........#",
        "#..........#",
        "#..........#",
        "#..........#",
        "#####++#####"
      ],
      npcs: [
        { name: "Elder", col: 5, row: 3,
          dialogue: {
            first: [
              "I am old. Ha ha ha.",
              ...STORY_ELDER_TOPICS
            ],
            repeat: STORY_ELDER_TOPICS
          } }
      ]
    }
  ]
};
