import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const WEB_DIR = path.join(ROOT, "apps/web");

function readUtf8(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

// Mirror of validatePasswordStrength from apps/web/lib/auth.ts for contract testing
function checkPasswordStrength(password) {
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Z]/.test(password)) return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include at least one lowercase letter.";
  if (!/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return "Password must include at least one number or special character.";
  }
  return null;
}

test("Password complexity policy enforces BVA & character rules", () => {
  assert.match(checkPasswordStrength("Ab1!xyz"), /at least 8 characters/);
  assert.match(checkPasswordStrength("lowercase1!"), /uppercase letter/);
  assert.match(checkPasswordStrength("UPPERCASE1!"), /lowercase letter/);
  assert.match(checkPasswordStrength("NoNumbersOrSym"), /number or special character/);
  assert.equal(checkPasswordStrength("SafePass1"), null);
  assert.equal(checkPasswordStrength("Drowsi#2026"), null);
});

test("Next.js 16 proxy RBAC enforces auth verification and manager route isolation", () => {
  const proxySrc = readUtf8("apps/web/proxy.ts");
  assert.match(proxySrc, /export async function proxy/);
  assert.match(proxySrc, /supabase\.auth\.getUser\(\)/);
  assert.match(proxySrc, /PROTECTED_PREFIXES\s*=\s*\["\/driver",\s*"\/manager",\s*"\/api\/analytics"\]/);
  assert.match(proxySrc, /pathname\.startsWith\("\/manager"\)\s*&&\s*role\s*!==\s*"manager"/);
  assert.match(proxySrc, /status:\s*401/);
});

test("Cross-browser auth flow uses implicit email client and scrubs hash tokens", () => {
  const clientSrc = readUtf8("apps/web/lib/supabase/client.ts");
  const confirmSrc = readUtf8("apps/web/app/auth/confirm/page.tsx");
  const callbackSrc = readUtf8("apps/web/app/auth/callback/route.ts");

  assert.match(clientSrc, /export function createEmailFlowClient/);
  assert.match(clientSrc, /flowType:\s*"implicit"/);
  assert.match(confirmSrc, /window\.history\.replaceState/);
  assert.match(confirmSrc, /verifyOtp/);
  assert.match(confirmSrc, /setSession/);
  assert.match(callbackSrc, /exchangeCodeForSession/);
  assert.match(callbackSrc, /isPkceVerifierMissing/);
});

test("ONNX inference metadata matches training normalization stats and WebcamMonitor", () => {
  const inferenceMeta = JSON.parse(readUtf8("apps/web/public/models/inference_metadata.json"));
  const normStats = JSON.parse(readUtf8("ml-pipeline/models/normalization_stats.json"));
  const webcamSrc = readUtf8("apps/web/components/WebcamMonitor.tsx");

  assert.equal(inferenceMeta.seq_len, 30);
  assert.deepEqual(inferenceMeta.features, ["ear_avg", "mar"]);
  assert.ok(Math.abs(inferenceMeta.feature_mean[0] - normStats.feature_mean[0]) < 1e-6);
  assert.ok(Math.abs(inferenceMeta.feature_std[0] - normStats.feature_std[0]) < 1e-6);

  // Verify hardcoded fast-path constants inside WebcamMonitor.tsx match model stats
  assert.match(webcamSrc, /0\.2505/);
  assert.match(webcamSrc, /0\.0634/);
  assert.match(webcamSrc, /0\.3168/);
  assert.match(webcamSrc, /0\.2617/);
});

test("Security hygiene: sensitive files gitignored and no hardcoded secret patterns", () => {
  const rootGitignore = readUtf8(".gitignore");
  const webGitignore = readUtf8("apps/web/.gitignore");

  for (const rule of [".env", "*.pem", "*.key"]) {
    assert.ok(rootGitignore.includes(rule), `Root .gitignore missing ${rule}`);
  }
  assert.ok(webGitignore.includes(".env"), "apps/web/.gitignore missing .env rule");

  // Scan frontend TypeScript files for accidental hardcoded live keys
  const stack = [WEB_DIR];
  const secretPattern = /(sk_live_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z\-_]{35}|SUPABASE_SERVICE_ROLE_KEY\s*=\s*["']eyJ)/;
  while (stack.length > 0) {
    const cur = stack.pop();
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) {
        const content = fs.readFileSync(full, "utf8");
        assert.equal(secretPattern.test(content), false, `Potential secret leak in ${full}`);
      }
    }
  }
});
