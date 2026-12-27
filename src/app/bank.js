// The gold a death cannot take, kept in localStorage between runs. (bankedGold itself is in state.js.)

const BANK_KEY = "mageQuest.bankedGold";

// The bank lives in localStorage so it survives a reload. Storage can be blocked (private
// browsing), and then the bank just lasts until the page closes.
function loadBank() {
  try {
    return readBankedGold(getFileStorage().getItem(BANK_KEY));
  } catch (error) {
    return 0;
  }
}

function saveBank(gold) {
  bankedGold = gold;
  try {
    getFileStorage().setItem(BANK_KEY, gold);
  } catch (error) {
    // not saved: see loadBank
  }
}
