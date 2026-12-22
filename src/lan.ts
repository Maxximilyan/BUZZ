import os from "node:os";

export function getLanIp(): string {
  const interfaces = os.networkInterfaces();
  const candidates: Array<{ name: string; address: string; score: number }> =
    [];

  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries ?? []) {
      if (
        entry.family === "IPv4" &&
        !entry.internal &&
        isUsableAddress(entry.address)
      ) {
        candidates.push({
          name,
          address: entry.address,
          score: scoreAddress(name, entry.address),
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address ?? "127.0.0.1";
}

function isUsableAddress(address: string): boolean {
  return !address.startsWith("169.254.");
}

function scoreAddress(name: string, address: string): number {
  const adapterName = name.toLowerCase();
  let score = 0;

  if (address.startsWith("192.168.")) {
    score += 100;
  } else if (address.startsWith("10.")) {
    score += 70;
  } else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(address)) {
    score += 60;
  }

  if (
    adapterName.includes("ethernet") ||
    adapterName.includes("wi-fi") ||
    adapterName.includes("wifi")
  ) {
    score += 30;
  }

  if (
    adapterName.includes("surfshark") ||
    adapterName.includes("wireguard") ||
    adapterName.includes("openvpn") ||
    adapterName.includes("vpn") ||
    adapterName.includes("virtual") ||
    adapterName.includes("tunnel")
  ) {
    score -= 200;
  }

  return score;
}
