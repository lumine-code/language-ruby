const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("language-ruby indentation boundaries", () => {
  let editor;
  beforeEach(async (t) => {
    editor = await globalThis.grammarFixtures.open(t, "language-ruby", "source.ruby");
    editor.update({ tabLength: 4, softTabs: true });
    await editor.whenGrammarSettled();
  });

  it("preserves an open list after string interpolation", async () => {
    editor.setText('items = ["#{value}",\n]');
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([0, Infinity]);
    editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(1), " ".repeat(4));
    assert.equal(editor.getCursorBufferPosition().column, 4);
  });

  it("does not indent after a rescue modifier", async () => {
    editor.setText("value = risky rescue nil");
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([0, Infinity]);
    editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(1), " ".repeat(0));
    assert.equal(editor.getCursorBufferPosition().column, 0);
  });

  it("still indents block keywords", async () => {
    editor.setText("if ready\nend");
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([0, Infinity]);
    editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(1), " ".repeat(4));
    assert.equal(editor.getCursorBufferPosition().column, 4);
  });
});
