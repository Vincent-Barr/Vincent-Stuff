describe("Item pictures", function () {
  it("are only ever enlarged a whole number of times, and never shrunk", function () {
    const square = { frameW: 16, frameH: 16 };
    const tall = { frameW: 16, frameH: 32 };
    expect(itemSpriteScale(square, 76, 2)).toBe(2);
    expect(itemSpriteScale(tall, 52, 2)).toBe(1);
    expect(itemSpriteScale(square, 12, 1)).toBe(1);
    expect(itemSpriteScale(tall, 12, 1)).toBe(1);
  });
});
