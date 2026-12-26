const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Conservative ruby indentation", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-ruby");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.ruby"));
    editor.update({ tabLength: 4, softTabs: true });
    await editor.whenGrammarSettled();
  });

  afterEach(() => editor?.destroy());

  for (const [name, source, row, columns] of [
    ["an unfinished quoted brace", 'value = "{', 0, 0],
    ["a quote followed by text", 'value = "hello {', 0, 0],
    ["an unfinished endless method string", 'def value = "{', 0, 0],
    ["a closed string before a real opener", 'value = "ok"; values = [', 0, 4],
    ["a clear unfinished container", "values = [", 0, 4],
    ["an outer array beside an inline branch", "values = [if ready then 1 else 2 end,\n]", 0, 4],
    ["a real block after an inline block", "if first; work; end; if second\nend", 0, 4],
    ["a balanced array containing an inline branch", "values = [if ready then 1 else 2 end]", 0, 0],
    ["a complete for loop", "for item in [1]; puts item; end", 0, 0],
    ["a complete while loop", "while ready do work end", 0, 0],
    ["an endless method", "def value = 1", 0, 0],
    ["an endless singleton method", "def self.value = 1", 0, 0],
    ["a for loop header", "for item in [1]\nend", 0, 4],
    ["a do loop header", "while ready do\nend", 0, 4],
    ["a postfix modifier", "work if ready", 0, 0],
    ["a literal and comment", 'value = "if class do" # end', 0, 0],
  ]) {
    it(`keeps the intended level after ${name}`, async () => {
      editor.setText(source);
      await editor.whenGrammarSettled();
      editor.setCursorBufferPosition([row, Infinity]);
      editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
      await editor.whenGrammarSettled();
      assert.equal(editor.lineTextForBufferRow(row + 1), " ".repeat(columns));
      assert.equal(editor.getCursorBufferPosition().column, columns);
    });
  }

  it("dedents a closing delimiter only when it is typed at the start of a row", async () => {
    editor.setText("values = [" + "\n    ");
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([1, Infinity]);
    editor.insertText("]", { autoIndent: true, autoDecreaseIndent: true });
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(1), "]");
  });

  it("preserves multiline literal contents during explicit reindent", async () => {
    const source = 'text = "first\n\tkeep this tab\n  keep these spaces"\n';
    editor.setText(source);
    await editor.whenGrammarSettled();
    editor.getBuffer().clearUndoStack();
    editor.autoIndentBufferRows(0, editor.getLastBufferRow() - 1);
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), source);
    editor.autoIndentBufferRows(0, editor.getLastBufferRow() - 1);
    assert.equal(editor.getText(), source);
  });

  it("does not add a level after a complete inline branch", async () => {
    for (const source of ["if ready; work; else; other; end", "case value; when 1; work; end"]) {
      editor.setText(source);
      await editor.whenGrammarSettled();
      editor.setCursorBufferPosition([0, Infinity]);
      editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
      await editor.whenGrammarSettled();
      assert.equal(editor.lineTextForBufferRow(1), "");
    }
  });
});
