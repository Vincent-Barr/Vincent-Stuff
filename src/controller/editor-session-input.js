// Clicks on the editor's buttons and keys typed in the editor.
// Part of the EditorSession class: the file that defines it loads first and holds the constructor and the basics.
// These methods are added to EditorSession by addEditorSessionMethods(), so they are used exactly as if they were written in the class.

class EditorSessionInputMethods {
  // What a click on a widget does. Returns something for the sketch to do (copy text, test the room,
  // go back to the title), or null when the session dealt with it all itself.
  handleWidget(id) {
    if (id !== "name") {
      this.nameFocused = false;
      this.nameSelected = false;
    }
    if (id === "music-prev") {
      this.cycleMusic(-1);
    } else if (id === "music" || id === "music-next") {
      this.cycleMusic(1);
    } else if (id === "test-loadout") {
      this.openTestLoadout();
    } else if (id === "test-loadout-close") {
      this.closeTestLoadout();
    } else if (id.startsWith("test-class:")) {
      this.setTestClass(id.slice(11));
    } else if (id.startsWith("test-weapon:")) {
      this.setTestWeapon(id.slice(12));
    } else if (id === "test-all-skills") {
      this.toggleTestAllSkills();
    } else if (id === "name") {
      this.focusName();
    } else if (id.startsWith("role:")) {
      this.setRole(id.slice(5));
    } else if (id.startsWith("category:")) {
      this.selectCategory(id.slice(9));
    } else if (id.startsWith("pal:")) {
      this.selectItem(id.slice(4));
    } else if (id.startsWith("stage:")) {
      this.toggleStage(Number(id.slice(6)));
    } else if (id === "cols-") {
      this.editor.setSize(this.editor.cols - 1, this.editor.rows);
    } else if (id === "cols+") {
      this.editor.setSize(this.editor.cols + 1, this.editor.rows);
    } else if (id === "rows-") {
      this.editor.setSize(this.editor.cols, this.editor.rows - 1);
    } else if (id === "rows+") {
      this.editor.setSize(this.editor.cols, this.editor.rows + 1);
    } else if (id === "paths") {
      this.togglePaths();
    } else if (id === "eraser") {
      this.toggleEraser();
    } else if (id === "undo") {
      this.editor.undo();
      this.pathStart = null;
    } else if (id === "redo") {
      this.editor.redo();
      this.pathStart = null;
    } else if (id === "clear") {
      this.editor.clear();
      this.pathStart = null;
    } else if (id === "save") {
      this.save();
    } else if (id === "library") {
      this.openLibrary();
    } else if (id === "new") {
      this.newRoom();
    } else if (id === "back") {
      return this.requestBack();
    } else if (id === "export") {
      return { type: "copy", text: this.exportText(), filename: this.editor.name + ".txt" };
    } else if (id === "export-all") {
      const text = this.exportAllText();
      if (text === null) {
        this.say("There are no saved rooms to export yet.");
        return null;
      }
      return { type: "copy", text, filename: "my-rooms.txt" };
    } else if (id === "test") {
      const problems = this.problems();
      if (problems.length > 0) {
        this.say("Fix this before testing: " + problems[0]);
        return null;
      }
      return {
        type: "test",
        template: this.editor.toTemplate(),
        loadout: {
          mageClass: this.testClass,
          weapon: this.testWeapon,
          allSkills: this.testAllSkills
        }
      };
    }
    return null;
  }

  // A key press. Returns { handled, effect }: handled says whether the key meant something here (so
  // the page should not act on it too), effect is what the sketch should do, as for handleWidget.
  handleKey({ key, keyCode, ctrl = false, shift = false }) {
    const done = (effect = null) => ({ handled: true, effect });
    if (this.testLoadoutOpen) {
      if (keyCode === KEY.ESCAPE) {
        this.closeTestLoadout();
        return done();
      }
      return { handled: false, effect: null };
    }
    if (this.mode === "library") {
      if (MENU_KEYS.up.includes(keyCode)) {
        this.moveLibrary(-1);
      } else if (MENU_KEYS.down.includes(keyCode)) {
        this.moveLibrary(1);
      } else if (keyCode === KEY.ENTER) {
        this.openLibraryRow(this.libraryIndex);
      } else if (keyCode === KEY.DELETE || keyCode === KEY.BACKSPACE) {
        this.deleteLibraryRow(this.libraryIndex);
      } else if (keyCode === KEY.ESCAPE) {
        this.mode = "edit";
      } else {
        return { handled: false, effect: null };
      }
      return done();
    }
    if (this.nameFocused) {
      if (keyCode === KEY.ENTER || keyCode === KEY.ESCAPE || keyCode === KEY.TAB) {
        this.nameFocused = false;
        this.nameSelected = false;
      } else if (keyCode === KEY.BACKSPACE) {
        this.backspaceName();
      } else if (typeof key === "string" && key.length === 1 && !ctrl) {
        this.typeName(key);
      } else {
        return { handled: false, effect: null };
      }
      return done();
    }
    if (ctrl && keyCode === KEY.Z) {
      if (shift) {
        this.editor.redo();
      } else {
        this.editor.undo();
      }
      this.pathStart = null;
      return done();
    }
    if (ctrl && keyCode === KEY.Y) {
      this.editor.redo();
      this.pathStart = null;
      return done();
    }
    if (ctrl && keyCode === KEY.S) {
      this.save();
      return done();
    }
    if (this.pathMode && (keyCode === KEY.ENTER || keyCode === KEY.BACKSPACE)) {
      if (keyCode === KEY.ENTER) {
        this.finishPath();
      } else {
        this.undoStop();
      }
      return done();
    }
    if (!ctrl && keyCode === KEY.V) {
      this.togglePaths();
      return done();
    }
    if (keyCode === KEY.ESCAPE) {
      if (this.menu) {
        this.menu = null;
        return done();
      }
      if (this.pathMode) {
        this.finishPath();
        return done();
      }
      return done(this.requestBack());
    }
    if (!ctrl && (keyCode === KEY.E)) {
      this.toggleEraser();
      return done();
    }
    return { handled: false, effect: null };
  }
}

addEditorSessionMethods(EditorSessionInputMethods);
