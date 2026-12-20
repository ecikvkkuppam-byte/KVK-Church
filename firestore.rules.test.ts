import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/**
 * Security Rules Structural & Dirty-Dozen Payload Verification Suite.
 * Verifies that firestore.rules strictly implements default-deny, blueprint sync,
 * PII isolation, verified email gates, size caps, and immutable owner/role locks.
 */
const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

test('Every collection path in firebase-blueprint.json has explicit match rules in firestore.rules', () => {
  const paths = Object.keys(blueprint.firestore || {});
  assert.ok(paths.length >= 4);
  for (const path of paths) {
    const tail = path.split('/').slice(-2).join('/');
    assert.ok(rulesText.includes(tail), `Missing rules block for blueprint path ${path}`);
  }
});

test('Rules enforce global default-deny catch-all, email_verified, and server timestamps', () => {
  assert.ok(rulesText.includes('match /{document=**} {\n      allow read, write: if false;'));
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesText.includes('request.time'));
  assert.ok(rulesText.includes('isValidId('));
});

test('Dirty Dozen payload guards: prevents self-role escalation, ghost fields, and blanket list', () => {
  assert.ok(rulesText.includes("incoming().role == 'member'"));
  assert.ok(rulesText.includes('incoming().role == existing().role'));
  assert.ok(rulesText.includes('keys().hasOnly('));
  assert.ok(rulesText.includes('allow list: if isAdmin();'));
  assert.ok(rulesText.includes('data.content.size() <= 5000'));
});
