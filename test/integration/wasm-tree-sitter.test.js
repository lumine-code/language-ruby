const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

describe("WASM Tree-sitter Ruby grammar", () => {
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-ruby");
  });

  it("tokenizes classes, methods and keywords", async () => {
    await runGrammarTests(path.join(__dirname, "../../spec/fixtures", "classes-wasm-ts.rb"), /#/);
  });

  it("folds code", async () => {
    await runFoldsTests(path.join(__dirname, "../../spec/fixtures", "folds.rb"), /#/);
  });

  it("injects the shared Tree-sitter regex grammar", async () => {
    await lumine.packages.activatePackage("language-regex");

    const grammar = lumine.grammars.grammarForScopeName("source.ruby");
    const editor = await lumine.workspace.open();
    editor.setGrammar(grammar);
    editor.setText("pattern = /^([a-z]+)$/");

    const languageMode = editor.getBuffer().getLanguageMode();
    await languageMode.ready;
    await languageMode.atTransactionEnd();

    const scopesAt = (needle) => {
      const index = editor.getText().indexOf(needle);
      const point = editor.getBuffer().positionForCharacterIndex(index);
      return editor.scopeDescriptorForBufferPosition(point).getScopesArray();
    };

    assert.ok(scopesAt("^").includes("keyword.control.anchor.regexp"));
    assert.ok(scopesAt("+").includes("keyword.operator.quantifier.regexp"));
    assert.ok(scopesAt("$").includes("keyword.control.anchor.regexp"));
  });

  it("distinguishes opening and closing block-parameter pipes", async () => {
    const editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.ruby"));
    editor.setText("[1].each { |a,b| a }\n[1].each { || 1 }");
    await editor.getBuffer().getLanguageMode().ready;

    const scopesAtPipe = (occurrence) => {
      const text = editor.getText();
      let index = -1;
      for (let count = 0; count <= occurrence; count++) index = text.indexOf("|", index + 1);
      return editor
        .scopeDescriptorForBufferPosition(editor.getBuffer().positionForCharacterIndex(index))
        .getScopesArray();
    };

    for (const opening of [0, 2]) {
      assert.ok(scopesAtPipe(opening).includes("punctuation.separator.parameters.begin.ruby"));
      assert.ok(!scopesAtPipe(opening).includes("punctuation.separator.parameters.end.ruby"));
    }
    for (const closing of [1, 3]) {
      assert.ok(scopesAtPipe(closing).includes("punctuation.separator.parameters.end.ruby"));
      assert.ok(!scopesAtPipe(closing).includes("punctuation.separator.parameters.begin.ruby"));
    }
  });

  it("distinguishes both delimiters of an empty regular expression", async () => {
    const editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.ruby"));
    editor.setText("pattern = //");
    await editor.getBuffer().getLanguageMode().ready;

    const opening = editor.scopeDescriptorForBufferPosition([0, 10]).getScopesArray();
    const closing = editor.scopeDescriptorForBufferPosition([0, 11]).getScopesArray();
    assert.ok(opening.includes("punctuation.definition.begin.regexp.ruby"));
    assert.ok(!opening.includes("punctuation.definition.end.regexp.ruby"));
    assert.ok(closing.includes("punctuation.definition.end.regexp.ruby"));
    assert.ok(!closing.includes("punctuation.definition.begin.regexp.ruby"));
  });

  it("distinguishes empty expression and percent-array delimiters", async () => {
    const editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.ruby"));
    editor.setText('value = ()\nwords = %w()\ntext = ""\nother = %q()\ntemplate = "#{}"');
    await editor.getBuffer().getLanguageMode().ready;

    const expressionOpening = editor.scopeDescriptorForBufferPosition([0, 8]).getScopesArray();
    const expressionClosing = editor.scopeDescriptorForBufferPosition([0, 9]).getScopesArray();
    assert.ok(
      expressionOpening.includes("punctuation.definition.expression.begin.bracket.round.ruby"),
    );
    assert.ok(
      !expressionOpening.includes("punctuation.definition.expression.end.bracket.round.ruby"),
    );
    assert.ok(
      expressionClosing.includes("punctuation.definition.expression.end.bracket.round.ruby"),
    );
    assert.ok(
      !expressionClosing.includes("punctuation.definition.expression.begin.bracket.round.ruby"),
    );

    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([1, 8])
        .getScopesArray()
        .includes("punctuation.definition.begin.array.bracket.round.ruby"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([1, 11])
        .getScopesArray()
        .includes("punctuation.definition.end.array.bracket.round.ruby"),
    );

    const stringOpening = editor.scopeDescriptorForBufferPosition([2, 7]).getScopesArray();
    const stringClosing = editor.scopeDescriptorForBufferPosition([2, 8]).getScopesArray();
    assert.ok(stringOpening.includes("punctuation.definition.string.begin.ruby"));
    assert.ok(!stringOpening.includes("punctuation.definition.string.end.ruby"));
    assert.ok(stringClosing.includes("punctuation.definition.string.end.ruby"));
    assert.ok(!stringClosing.includes("punctuation.definition.string.begin.ruby"));
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([3, 8])
        .getScopesArray()
        .includes("punctuation.definition.string.begin.ruby"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([3, 11])
        .getScopesArray()
        .includes("punctuation.definition.string.end.ruby"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([4, 12])
        .getScopesArray()
        .includes("punctuation.section.embedded.begin.ruby"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([4, 14])
        .getScopesArray()
        .includes("punctuation.section.embedded.end.ruby"),
    );
  });
});
