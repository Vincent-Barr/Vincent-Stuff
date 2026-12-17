// The test loadout of the editor: the class, weapon and skills a test run starts with.
// Part of the EditorSession class: the file that defines it loads first and holds the constructor and the basics.
// These methods are added to EditorSession by addEditorSessionMethods(), so they are used exactly as if they were written in the class.

class EditorSessionTestMethods {
  setTestClass(mageClass) {
    if (!EDITOR_TEST_CLASSES.includes(mageClass)) {
      return false;
    }
    this.testClass = mageClass;
    return true;
  }

  setTestWeapon(weaponName) {
    if (!Object.hasOwn(WEAPON_DEFS, weaponName)) {
      return false;
    }
    this.testWeapon = weaponName;
    return true;
  }

  toggleTestAllSkills() {
    this.testAllSkills = !this.testAllSkills;
  }

  openTestLoadout() {
    this.testLoadoutOpen = true;
  }

  closeTestLoadout() {
    this.testLoadoutOpen = false;
  }
}

addEditorSessionMethods(EditorSessionTestMethods);
