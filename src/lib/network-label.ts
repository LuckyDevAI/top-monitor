// Visible LAN adapter text: always short enough to fit the 100x100 tile on one line.
export const MAX_INTERFACE_LABEL = 20;

const NOISE_WORDS =
  /\b(family controller|family|controller|adaptor|adapter|network card|network adapter|nic)\b/gi;

function collapse(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/\s*·\s*/g, " · ")
    .replace(/(?:·\s*)+/g, "· ")
    .replace(/^\s*·\s*/, "")
    .replace(/\s*·\s*$/, "")
    .trim();
}

function joinLabel(prefix: string, device: string): string {
  return collapse(device ? `${prefix} · ${device}` : prefix);
}

function truncateLabel(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Keeps the adapter text shown inside the network tile at most `max` characters.
 * Noise words are dropped first, then the vendor token, so the connection type
 * and the speed class survive; the full name stays available in tooltips/data.
 */
export function shortenInterfaceLabel(name: string, max = MAX_INTERFACE_LABEL): string {
  const cleaned = collapse(name.replace(NOISE_WORDS, " "));
  if (cleaned.length <= max) return cleaned;

  const [prefixPart, ...restParts] = cleaned.split("·");
  const prefix = (prefixPart ?? "").trim();
  const deviceWords = restParts
    .join("·")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0 && word !== "·");

  if (deviceWords.length > 1) {
    for (let drop = 1; drop < deviceWords.length; drop += 1) {
      const candidate = joinLabel(prefix, deviceWords.slice(drop).join(" "));
      if (candidate.length <= max) return candidate;
    }
    return truncateLabel(joinLabel(prefix, deviceWords[deviceWords.length - 1] ?? ""), max);
  }

  const words = cleaned.split(/\s+/).filter((word) => word.length > 0 && word !== "·");
  for (let drop = 1; drop < words.length - 1; drop += 1) {
    const candidate = words.slice(drop).join(" ");
    if (candidate.length <= max) return candidate;
  }
  return truncateLabel(words[words.length - 1] ?? cleaned, max);
}
