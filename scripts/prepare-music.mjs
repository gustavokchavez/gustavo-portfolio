import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { records, audioPath } from "../src/mixer/library.js";

// Only publish byte-for-byte copies of the four reviewed CC0 releases.
// Everything lives alongside the application after a successful build.
const target = process.argv.includes("--dist") ? "dist" : "public";
await mkdir(target + "/audio", { recursive: true });
function matches(record, data) {
  return (
    data.length === record.bytes &&
    createHash("sha256").update(data).digest("hex") === record.sha256
  );
}
async function install(record) {
  const path = target + audioPath(record);
  const existing = await readFile(path).catch((e) => {
    if (e.code !== "ENOENT") throw e;
  });
  if (existing && matches(record, existing)) return;
  const url = "https://wsos.app/media/music/" + record.id + ".m4a";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(14000) });
      if (!res.ok) throw Error(record.id + " returned " + res.status);
      const data = Buffer.from(await res.arrayBuffer());
      if (!matches(record, data))
        throw Error(record.id + " does not match the reviewed CC0 file");
      await writeFile(path, data);
      console.log("Verified " + record.name + " (" + data.length + " bytes)");
      return;
    } catch (e) {
      if (attempt) throw e;
      console.warn(
        "Retrying " + record.id + " after " + (e.cause?.code || e.message),
      );
    }
  }
}
await Promise.all(records.map(install));
