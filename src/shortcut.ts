import fs from "node:fs";
import path from "node:path";
import type { Shell } from "electron";

const description = "BUZZ • Quiz Host";
const appUserModelId = "local.buzz.app";

export function ensureShortcut(
  shell: Pick<Shell, "readShortcutLink" | "writeShortcutLink">,
  desktop: string,
  userData: string,
  launcher: string,
) {
  // Portable builds extract process.execPath into a temporary folder.
  const target = path.resolve(launcher);
  if (!fs.existsSync(target)) return;
  const link = path.join(desktop, "BUZZ.lnk");
  const icon = path.join(userData, "buzz.ico");
  const exists = fs.existsSync(link);
  const current = exists ? shell.readShortcutLink(link) : undefined;
  if (
    current &&
    (current.description !== description ||
      current.appUserModelId !== appUserModelId)
  )
    return;

  // Explorer must still be able to read the icon after BUZZ exits.
  const source = fs.readFileSync(
    path.join(__dirname, "..", "public", "buzz.ico"),
  );
  fs.mkdirSync(userData, { recursive: true });
  if (!fs.existsSync(icon) || !source.equals(fs.readFileSync(icon)))
    fs.writeFileSync(icon, source);

  const cwd = path.dirname(target);
  if (
    current?.target === target &&
    current.icon === icon &&
    current.cwd === cwd
  )
    return;
  if (
    !shell.writeShortcutLink(link, exists ? "update" : "create", {
      target,
      cwd,
      description,
      appUserModelId,
      icon,
      iconIndex: 0,
    })
  )
    throw new Error("Could not save BUZZ shortcut");
}
