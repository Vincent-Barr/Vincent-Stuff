// What the overworld NPCs have to say about the world: the menu pages and the answers their choices go to.
// Used by the NPCs in the overworld templates (overworld-first-meadow.js and the other overworld-*.js files).

// Story topics: a menu page (id "ask") and the pages its choices go to. NPCs that use them say a
// greeting first, then the menu; on later talks this run they go straight to the menu.
const STORY_BACK = [
  { label: "Ask something else", goto: "ask" },
  { label: "Goodbye", action: "end" }
];
const STORY_WANDERER_TOPICS = [
  {
    id: "ask",
    text: "Most folk left when monsters started crawling out of the cellars. What do you want to know?",
    choices: [
      { label: "What happened here?", goto: "what" },
      { label: "Who is Aldric?", goto: "aldric" },
      { label: "Any advice?", goto: "advice" },
      { label: "Goodbye", action: "end" }
    ]
  },
  {
    id: "what",
    text: "A year ago the ground started to hum. Then the cellars filled with jelly and bones. Then the glow started up on the peak.",
    choices: STORY_BACK
  },
  {
    id: "aldric",
    text: "The old Mage's last apprentice. Brightest kid this valley ever had. He went up the peak after his sister died and never came down.",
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
    text: "My last student. Fire came to him like breathing. When his sister Maren fell ill, he swore no spell would be beyond him."
  },
  {
    id: "aldric-end",
    text: "She died anyway. He climbed the peak with every book I owned on death. The glow you see at night is him, still trying.",
    choices: STORY_BACK
  },
  {
    id: "seals",
    text: "I sealed him in behind three wards: the cellars, the crypt and the vault. Every monster down there is one of his spells leaking through."
  },
  {
    id: "seals-end",
    text: "Break all three and you will reach him. Fire, ice or mind, a steady hand beats a strong spell.",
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
const STORY_HERMIT_TOPICS = [
  {
    id: "ask",
    text: "I have lived on this peak since before the glow. Ask.",
    choices: [
      { label: "What is in the vault?", goto: "vault" },
      { label: "How do I beat Aldric?", goto: "beat" },
      { label: "What is he trying to do?", goto: "goal" },
      { label: "Goodbye", action: "end" }
    ]
  },
  {
    id: "vault",
    text: "Heat, and turrets in every wall. At the bottom waits one of his Demon Knights, angrier than the last. Ice cools it. Fire only feeds it.",
    choices: STORY_BACK
  },
  {
    id: "beat",
    text: "His ice is the coldest in the world, so do not answer it with more. Mind magic gets through. He never could guard his own thoughts.",
    choices: STORY_BACK
  },
  {
    id: "goal",
    text: "He is not trying to rule anything. He is trying to open a door that only opens one way. If he does, I do not think it closes again.",
    choices: STORY_BACK
  }
];
