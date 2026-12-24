describe("Light with height", function () {
  const light = { x: 0, y: 0, z: 0, r: 50, color: [255, 255, 255], intensity: 1, flicker: 0, seed: 0 };
  const area = { darkness: 200, shade: [0, 0, 0] };

  it("fades up a wall", function () {
    expect(wallLightLevel([light], area, 0, 0, 2, 0)[0]).toBeGreaterThan(wallLightLevel([light], area, 0, 0, 30, 0)[0]);
  });

  it("makes a smaller, dimmer pool from a raised light", function () {
    const raised = raisedLight({ ...light, z: 30 });
    expect(raised.r).toBeLessThan(light.r);
    expect(raised.intensity).toBeLessThan(light.intensity);
  });
});
