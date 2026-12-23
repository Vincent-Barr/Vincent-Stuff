describe("Editor enemy menu", function () {
  it("opens on a hold, and lets a path cross another enemy", function () {
    const session = new EditorSession(null);
    session.editor.paint(3, 3, "B");
    session.editor.paint(5, 3, "B");
    session.startHold(3, 3);
    for (let i = 0; i < EDITOR_HOLD_FRAMES; i++) {
      session.tick();
    }
    expect(session.menu).toEqual({ col: 3, row: 3 });
    session.chooseMenu("path");
    session.patrolCell(5, 3);
    session.patrolCell(5, 5);
    session.patrolCell(5, 5);
    expect(session.pathMode).toBeFalse();
    expect(session.editor.validPatrols()[0].length).toBe(3);
  });
});
