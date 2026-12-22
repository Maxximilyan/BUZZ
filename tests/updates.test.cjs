const test = require("node:test");
const assert = require("node:assert/strict");
const { selectUpdate, stageUpdate } = require("../dist/updates");
const fs = require("node:fs/promises"),
  path = require("node:path");
const data = Buffer.from("BUZZ update fixture");
const hash = require("node:crypto")
  .createHash("sha256")
  .update(data)
  .digest("hex");
const name = "BUZZ-0.10.0-x64.exe";
const asset = {
  name,
  size: data.length,
  digest: "sha256:" + hash,
  state: "uploaded",
  browser_download_url:
    "https://github.com/Maxximilyan/BUZZ/releases/download/v0.10.0/" + name,
};
const release = {
  tag_name: "v0.10.0",
  draft: false,
  prerelease: false,
  assets: [asset],
};
test("only newer stable versions from the expected repository are offered", () => {
  assert.equal(selectUpdate("0.9.8", release).version, "0.10.0");
  assert.equal(selectUpdate("0.10.0", release), null);
  assert.equal(selectUpdate("1.0.0", release), null);
  for (const flag of ["draft", "prerelease"])
    assert.equal(selectUpdate("0.1.2", { ...release, [flag]: true }), null);
  for (const bad of [
    { digest: null },
    { size: 0 },
    { name: "BUZZ.zip" },
    { browser_download_url: "https://example.org/BUZZ.exe" },
  ]) {
    assert.throws(() =>
      selectUpdate("0.1.2", { ...release, assets: [{ ...asset, ...bad }] }),
    );
  }
});
test("only complete, digest-verified updates survive staging and original file is preserved", async (t) => {
  const dir = await fs.mkdtemp(path.resolve("dist/test-update-"));
  const target = path.join(dir, "BUZZ.exe");
  await fs.writeFile(target, "old");
  t.after(async () => {
    await fs.unlink(target);
    await fs.rmdir(dir);
  });
  t.mock.method(global, "fetch", async () => new Response(data));
  const update = selectUpdate("0.3.0", release);
  for (const bad of [
    { hash: "0".repeat(64) },
    { size: data.length - 1 },
    { size: data.length + 1 },
  ]) {
    await assert.rejects(stageUpdate(target, { ...update, ...bad }, () => {}));
    assert.deepEqual(await fs.readdir(dir), ["BUZZ.exe"]);
  }
  const progress = [];
  const staged = await stageUpdate(target, update, (p) => progress.push(p));
  assert.equal(progress.at(-1), 100);
  assert.deepEqual(await fs.readFile(staged), data);
  assert.equal(await fs.readFile(target, "utf8"), "old");
  await fs.unlink(staged);
});
