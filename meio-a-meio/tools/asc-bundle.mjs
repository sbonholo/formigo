// Registers the iOS bundle ID with the App Store Connect API key (no Mac, no
// exported certificate) and checks the App Store Connect app record exists.
// Apple does not allow creating the app record through the API; that is one
// click in App Store Connect. Usage: node tools/asc-bundle.mjs <bundle-id> "<name>"
import { createPrivateKey, sign } from 'node:crypto';
import { appendFileSync } from 'node:fs';

const API = 'https://api.appstoreconnect.apple.com/v1';
const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

function token({ keyId, issuerId, p8 }) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: issuerId, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
  const key = createPrivateKey(p8.includes('BEGIN') ? p8 : `-----BEGIN PRIVATE KEY-----\n${p8}\n-----END PRIVATE KEY-----`);
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64url(sig)}`;
}

async function api(t, method, path, body) {
  const r = await fetch(API + path, { method, headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`App Store Connect ${method} ${path}: HTTP ${r.status} ${JSON.stringify(json.errors ?? json).slice(0, 400)}`);
  return json;
}

const [bundleId, name = bundleId] = process.argv.slice(2);
const env = process.env;
const missing = ['ASC_KEY_ID', 'ASC_ISSUER_ID', 'ASC_KEY_P8'].filter((k) => !env[k]);
if (missing.length) { console.error(`::error::missing secrets: ${missing.join(', ')}`); process.exit(1); }
const t = token({ keyId: env.ASC_KEY_ID, issuerId: env.ASC_ISSUER_ID, p8: env.ASC_KEY_P8 });
const q = encodeURIComponent(bundleId);
const found = (await api(t, 'GET', `/bundleIds?filter[identifier]=${q}&limit=5`)).data?.find((x) => x.attributes?.identifier === bundleId);
if (!found) {
  await api(t, 'POST', '/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: bundleId, name, platform: 'IOS' } } });
  console.log(`Registered bundle ID ${bundleId}`);
} else console.log(`Bundle ID ${bundleId} already registered`);
const apps = (await api(t, 'GET', `/apps?filter[bundleId]=${q}&limit=5`)).data ?? [];
const ready = apps.length > 0;
console.log(ready ? `App Store Connect app: ${apps[0].id}` : `::warning::No App Store Connect app for ${bundleId} yet: create it in App Store Connect (Apps > + > New App), then run again.`);
if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `ready=${ready}\n`);
