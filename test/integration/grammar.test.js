const { describe, beforeEach, it } = require("node:test");
const path = require("path");

const GRAMMAR_TEST_FILES = ["syntax.rb"];

describe("Grammar tests", () => {
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-ruby");
  });

  it("passes grammar tests", async () => {
    for (let file of GRAMMAR_TEST_FILES) {
      await runGrammarTests(path.join(__dirname, "../../spec/fixtures", "grammar", file), /#/);
    }
  });
});
