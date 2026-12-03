const test=require("node:test"),assert=require("node:assert/strict");
const {cleanReleaseNotes}=require("../src/release-notes.cjs");
test("hides GitHub compare URL",()=>assert.deepEqual(cleanReleaseNotes("**Full Changelog**: https://github.com/a/b/compare/old...new"),[]));
test("reads actual release bullets",()=>assert.deepEqual(cleanReleaseNotes("## Qué cambió\n- Marco visible\n- **Escaneo manual**\n**Full Changelog**: https://github.com/a/b"),["Marco visible","Escaneo manual"]));
