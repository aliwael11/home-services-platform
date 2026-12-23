// NFR-SEC-09: fails on a high or critical npm advisory that nobody has looked at yet.
// Accepted ones are listed here with the reason, so a new one stands out.
import { spawnSync } from "node:child_process";

const ACCEPTED = {
  // Both come with the Prisma CLI, which only runs `migrate deploy` when the API starts.
  // No request reaches them. Remove when Prisma ships newer versions.
  "GHSA-7589-6fvf-x4pw":
    "effect: slow regex on crafted input; used to read our own config file",
  "GHSA-f763-mv98-7rv9": "mysql2: SQL injection on MySQL; we use PostgreSQL",
};

const { stdout } = spawnSync(
  "npm",
  ["audit", "--package-lock-only", "--json"],
  {
    encoding: "utf8",
    maxBuffer: 50 * 1024 * 1024,
  },
);
const report = JSON.parse(stdout);
if (!report.vulnerabilities) {
  console.error("npm audit gave no report:", report.message ?? report);
  process.exit(2);
}

const advisories = new Map();
for (const { via } of Object.values(report.vulnerabilities)) {
  for (const a of via) {
    if (typeof a === "object" && ["high", "critical"].includes(a.severity)) {
      advisories.set(a.url.split("/").pop(), a);
    }
  }
}

let failed = false;
for (const [id, a] of advisories) {
  const reason = ACCEPTED[id];
  console.log(
    `${reason ? "accepted" : "NEW"}  ${a.severity}  ${a.name}  ${a.url}`,
  );
  failed ||= !reason;
}
for (const id of Object.keys(ACCEPTED)) {
  if (!advisories.has(id))
    console.log(`no longer reported, remove it from ACCEPTED: ${id}`);
}
console.log("All severities:", JSON.stringify(report.metadata.vulnerabilities));
process.exit(failed ? 1 : 0);
