describe("Editor enemy menu", function () {
  it("opens on a hold, and lets a path cross another enemy", function () {
    const session = new EditorSession(null);
    const char = Object.keys(ENEMY_CHARS).find(isPathingEnemyChar);
    session.editor.paint(3, 3, char);
    session.editor.paint(5, 3, char);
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

  it("drags out corners, edits a stop and moves the enemy with its path", function () {
    const session = new EditorSession(null);
    const char = Object.keys(ENEMY_CHARS).find(isPathingEnemyChar);
    const spots = () => session.editor.validPatrols()[0].map((s) => [s.col, s.row]);
    session.editor.paint(3, 3, char);
    session.editPath(3, 3);
    session.grabPath(3, 3);
    session.dragPath(6, 3);
    session.dragPath(6, 5);
    session.releasePath();
    expect(spots()).toEqual([[3, 3], [6, 3], [6, 5]]);
    session.grabPath(6, 3);
    session.dragPath(7, 3);
    session.releasePath();
    expect(spots()).toEqual([[3, 3], [7, 3], [6, 5]]);
    session.finishPath();
    session.moveEnemy(3, 3, 3, 4);
    expect(spots()).toEqual([[3, 4], [7, 4], [6, 6]]);
    session.editor.undo();
    expect(spots()).toEqual([[3, 3], [7, 3], [6, 5]]);
  });
});
