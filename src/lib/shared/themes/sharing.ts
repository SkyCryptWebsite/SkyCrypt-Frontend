import * as devalue from "devalue";
import { mergeThemeWithDefaults } from "./engine";
import { partialThemeV5Schema, themeV5Schema } from "./schema";
import type { ThemeV5 } from "./schema";

const through = (data: BlobPart, transform: ReadableWritablePair) =>
  new Response(new Blob([data]).stream().pipeThrough(transform));

export async function encodeTheme(theme: ThemeV5): Promise<string> {
  const result = themeV5Schema.safeParse(theme);
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? "Cannot encode invalid theme");
  }

  const { id, name, author } = result.data.metadata;
  const json = devalue.stringify({ ...result.data, metadata: { id, name, author } });
  const compressed = await through(json, new CompressionStream("deflate")).arrayBuffer();
  return btoa(String.fromCharCode(...new Uint8Array(compressed)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

export async function decodeTheme(hash: string): Promise<ThemeV5 | null> {
  try {
    const compressed = Uint8Array.from(atob(hash.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const json = await through(compressed, new DecompressionStream("deflate")).text();
    const result = partialThemeV5Schema.safeParse(devalue.parse(json));
    return result.success ? mergeThemeWithDefaults(result.data) : null;
  } catch {
    return null;
  }
}

export async function getThemeShareURL(theme: ThemeV5): Promise<string> {
  const encoded = await encodeTheme(theme);
  return `${window.location.origin}?theme=${encoded}`;
}
