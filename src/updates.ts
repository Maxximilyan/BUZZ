import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const repo = "Maxximilyan/BUZZ";
const versionPattern = /^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;
type Asset = {
  name: string;
  state: string;
  size: number;
  digest: string;
  browser_download_url: string;
};
type Release = {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  assets: Asset[];
};
export type Update = {
  version: string;
  url: string;
  size: number;
  hash: string;
};

export function selectUpdate(current: string, release: Release): Update | null {
  if (release.draft || release.prerelease) return null;
  const version = release.tag_name.slice(1);
  if (
    !release.tag_name.startsWith("v") ||
    !versionPattern.test(version) ||
    !versionPattern.test(current)
  )
    throw Error("Invalid version");
  const parts = current.split(".").map(Number);
  const difference = version
    .split(".")
    .map((v, i) => Number(v) - parts[i])
    .find((n) => n !== 0);
  if (!difference || difference < 0) return null;
  const name = "BUZZ-" + version + "-x64.exe";
  const url =
    "https://github.com/" +
    repo +
    "/releases/download/v" +
    version +
    "/" +
    name;
  const file = release.assets.find(
    (a) => a.name === name && a.state === "uploaded",
  );
  if (
    !file ||
    file.browser_download_url !== url ||
    !Number.isSafeInteger(file.size) ||
    file.size < 1 ||
    file.size > 300 * 1024 * 1024 ||
    !/^sha256:[0-9a-f]{64}$/.test(file.digest)
  )
    throw Error("Invalid release asset");
  return { version, url, size: file.size, hash: file.digest.slice(7) };
}

export async function checkLatest(current: string) {
  const response = await fetch(
    "https://api.github.com/repos/" + repo + "/releases/latest",
    {
      headers: {
        "User-Agent": "BUZZ/" + current,
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    },
  );
  if (!response.ok) throw Error("GitHub " + response.status);
  return selectUpdate(current, await response.json());
}

export async function stageUpdate(
  launcher: string,
  update: Update,
  progress: (percent: number) => void,
) {
  const response = await fetch(update.url, {
    signal: AbortSignal.timeout(240000),
  });
  if (!response.ok || !response.body) throw Error("Download failed");
  const staged = launcher + "." + randomUUID() + ".partial";
  const file = await fs.open(staged, "wx");
  try {
    const hash = createHash("sha256");
    let bytes = 0,
      percent = -1;
    try {
      const reader = response.body.getReader();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > update.size) {
          await reader.cancel();
          throw Error("Size exceeded");
        }
        hash.update(value);
        await file.writeFile(value);
        const next = Math.floor((100 * bytes) / update.size);
        if (next !== percent) {
          progress(next);
          percent = next;
        }
      }
      if (bytes !== update.size || hash.digest("hex") !== update.hash)
        throw Error("Verification failed");
      await file.sync();
    } finally {
      await file.close();
    }
    return staged;
  } catch (error) {
    await fs.unlink(staged).catch(() => {});
    throw error;
  }
}

export async function restartWithUpdate(
  launcher: string,
  staged: string,
  hash: string,
  userData: string,
) {
  // Run outside of the launcher's temporary extraction directory.
  const helper = path.join(userData, "BuzzUpdate.exe");
  await fs.writeFile(
    helper,
    await fs.readFile(path.join(__dirname, "BuzzUpdate.exe")),
  );
  const child = spawn(helper, [launcher, staged, hash, String(process.pid)], {
    cwd: userData,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", "pipe", "ignore"],
  });
  await new Promise<void>((resolve, reject) => {
    let output = "";
    child.on("error", reject);
    child.on("exit", () => reject(Error("Updater exited " + output)));
    child.stdout.on("data", (chunk) => {
      output += chunk;
      if (output.trim() === "READY") resolve();
    });
  });
  child.stdout.destroy();
  child.unref();
}
