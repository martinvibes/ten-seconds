// Shared by the website's phones: reading the streamed steps, and splitting a
// USSD reply into its CON or END and the text the caller sees.

import type { PhoneEvent } from "../lib/web-phone";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

export function splitReply(reply: string): { open: boolean; body: string } {
  const m = /^\s*(CON|END)\s+([\s\S]*)$/.exec(reply);
  return m ? { open: m[1] === "CON", body: m[2] } : { open: false, body: reply };
}

export async function* readEvents(res: Response): AsyncGenerator<PhoneEvent> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut = buffer.indexOf("\n");
    while (cut >= 0) {
      const line = buffer.slice(0, cut).trim();
      buffer = buffer.slice(cut + 1);
      if (line) yield JSON.parse(line) as PhoneEvent;
      cut = buffer.indexOf("\n");
    }
  }
  if (buffer.trim()) yield JSON.parse(buffer) as PhoneEvent;
}
