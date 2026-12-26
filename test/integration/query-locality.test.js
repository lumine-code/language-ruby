const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { Point } = require("lumine");

describe("Ruby highlight query locality", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-ruby");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.ruby"));
  });

  afterEach(() => editor?.destroy());

  async function setUp(text) {
    editor.setText(text);
    await editor.languageMode.ready;
    await editor.languageMode.atTransactionEnd();
  }

  async function captures() {
    const capturesQuery = await editor.getGrammar().getQuery("highlightsQuery");
    const queryRoot = editor.getSyntaxNodeAtBufferPosition([0, 0], (node) => !node.parent);
    return capturesQuery.captures(queryRoot, {
      startPosition: new Point(2998, 0),
      endPosition: new Point(3004, 0),
    });
  }

  it("keeps hash and block-parameter punctuation leaf-rooted", async () => {
    const query = fs.readFileSync(
      path.join(__dirname, "../..", "grammars", "ruby-highlights.scm"),
      "utf8",
    );
    assert.ok(!query.includes('(hash\n "{"'));
    assert.ok(!query.includes('(block_parameters\n  ","'));
    assert.ok(!query.includes("(block_parameters (identifier)"));
    assert.ok(!query.includes("(destructured_parameter (identifier)"));
    assert.ok(!query.includes("(lambda_parameters (identifier)"));
    assert.ok(!query.includes("(method_parameters (identifier)"));
    assert.ok(!query.includes('(parenthesized_statements\n "("'));
    assert.ok(!query.includes('((string_array ")"'));
    assert.ok(!query.includes('((symbol_array ")"'));
    assert.doesNotMatch(query, /\(string\s*\n\s*"\\""/);
    assert.doesNotMatch(query, /\(subshell\s*\n\s*"`"/);
    assert.doesNotMatch(query, /\(interpolation\s*\n\s*"#\{"/);
    assert.ok(query.includes("(#is? test.childOfType block_parameters)"));

    await setUp("value = { key: 1 }\n[1].each { |a,b| a }");
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([0, 8])
        .getScopesArray()
        .includes("punctuation.definition.hash.begin.bracket.curly.ruby"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([1, 13])
        .getScopesArray()
        .includes("punctuation.separator.parameters.ruby"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([1, 12])
        .getScopesArray()
        .includes("variable.parameter.function.block.ruby"),
    );

    const hashLines = ["value = {"];
    for (let i = 0; i < 6000; i++) hashLines.push(`  key_${i}: value_${i},`);
    hashLines.push("}");
    await setUp(hashLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const blockLines = ["foo do |"];
    for (let i = 0; i < 6000; i++) blockLines.push(`  value_${i}${i === 5999 ? "" : ","}`);
    blockLines.push("|", "end");
    await setUp(blockLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const methodLines = ["def benchmark("];
    for (let i = 0; i < 6000; i++) {
      methodLines.push(`  value_${i}${i === 5999 ? "" : ","}`);
    }
    methodLines.push(")", "  nil", "end");
    await setUp(methodLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const lambdaLines = ["value = ->("];
    for (let i = 0; i < 6000; i++) {
      lambdaLines.push(`  value_${i}${i === 5999 ? "" : ","}`);
    }
    lambdaLines.push(") { nil }");
    await setUp(lambdaLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const expressionLines = ["value = ("];
    for (let i = 0; i < 6000; i++) expressionLines.push(`  value_${i}`);
    expressionLines.push(")");
    await setUp(expressionLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const wordLines = ["value = %w("];
    for (let i = 0; i < 6000; i++) wordLines.push(`  value_${i}`);
    wordLines.push(")");
    await setUp(wordLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const stringLines = ['value = "'];
    for (let i = 0; i < 6000; i++) stringLines.push(`  line #{value_${i}}`);
    stringLines.push('"');
    await setUp(stringLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const subshellLines = ["value = `"];
    for (let i = 0; i < 6000; i++) subshellLines.push(`  line #{value_${i}}`);
    subshellLines.push("`");
    await setUp(subshellLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);

    const interpolationLines = ['value = "#{'];
    for (let i = 0; i < 6000; i++) interpolationLines.push(`  value_${i}`);
    interpolationLines.push('}"');
    await setUp(interpolationLines.join("\r\n"));
    assert.ok((await captures()).length <= 96);
  });
});
