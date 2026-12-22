// The NPC who sells checkpoints (checkpoint.js). Written in an npcs list with checkpoint: true.

class CheckpointKeeper extends Npc {
  // Says reply once when there is one (the result of a purchase), else makes the offer.
  getDialoguePages() {
    if (this.reply) {
      const reply = this.reply;
      this.reply = null;
      return [reply];
    }
    return [{
      text: "Give me your Thrills and I will remember you. One death, then you need a new one.",
      choices: [
        { label: "Buy a checkpoint (" + CHECKPOINT_PRICE + " Thrills)", action: "shop" },
        { label: "Not now", action: "end" }
      ]
    }];
  }
}
