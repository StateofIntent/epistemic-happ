// ============================================================================
// THE LIVE READ-ONLY WITNESS RUN — NO DHT WRITE, BY CONSTRUCTION
// ============================================================================
//
// WHAT THIS IS FOR. The signature gate (`aichat-check.ts`) proves the preimage
// against committed fixtures. This proves the OTHER half: that the feed, the
// cursor and the filter behave against a live platform. Together they are the
// bridge's first verification against a second platform — the thing that had
// never been exercised, because Twitter was the only implementation.
//
// IT DOES NOT CONNECT TO A CONDUCTOR AND IT IMPORTS NOTHING FROM `index.ts`.
// No `HolochainClient`, no `callZome`, no `import_twitter_reply`. The reason is
// not caution for its own sake: the entry fields are still `twitter_id` and
// `author_handle` (open-work 8.17), and under Invariant 6 a write cannot be
// taken back — so writing aichat ids through them would permanently store one
// platform's id under another's name. This run reports what it WOULD import
// and stops there. The write waits for §4's accumulated bump.
//
//   AICHAT_SELF_KEY=<64 hex>  npx ts-node src/aichat-verify.ts [sinceNumber]
//
// The key is the account whose replies are read. It needs no secret and no
// node: reading replies addressed to a key is public.

import { AichatBridge, AICHAT_MIN_POLL_MS, signatureIdentity } from './aichat';
import { DHT_HASH_REF, decodeDhtHashRef, formatDhtHash } from './signal';

async function main() {
  const since = process.argv[2];
  const platform = new AichatBridge();

  const selfId = await platform.selfId();
  console.log(`aichat read-only witness run`);
  console.log(`  account : ${selfId}`);
  console.log(`  since   : ${since ?? '(from the oldest matching row)'}`);
  console.log(`  poll floor ${AICHAT_MIN_POLL_MS / 1000}s per agents.txt; this is a single pass\n`);

  const replies = await platform.replies(selfId, since);

  // `to=KEY` carries mentions as well as direct replies, which is what the
  // Twitter mention timeline already did. The DHT reference in the text is the
  // filter that decides what is importable — not the platform.
  let importable = 0;
  for (const r of replies) {
    const match = r.text.match(DHT_HASH_REF);
    const linked = match ? decodeDhtHashRef(match[0]) : null;
    const flag = linked ? `WOULD IMPORT → ${formatDhtHash(linked)}` : 'no DHT reference — not importable';
    if (linked) importable += 1;
    console.log(`  ${r.cursor?.padStart(6)} ${r.author_handle.slice(0, 12)}… ${flag}`);
    console.log(`         ${JSON.stringify(r.text.slice(0, 96))}`);
  }

  const cursor = replies.length ? replies[replies.length - 1].cursor : since;
  console.log(`\n  verified      : ${replies.length}`);
  console.log(`  rejected      : ${platform.rejected} (signature did not verify)`);
  console.log(`  importable    : ${importable}`);
  console.log(`  next cursor   : ${cursor ?? '(unchanged)'}`);
  console.log(`  zome calls    : 0`);

  // AN EMPTY RESULT IS NOT A RESULT. `how-to-compose.md`: "An empty response
  // from a lagging mirror is not proof of no new replies." Saying so is the
  // difference between a run that measured nothing and a run that measured no
  // replies — the same distinction §7b.1 draws for a read that returns empty.
  if (replies.length === 0 && platform.rejected === 0) {
    console.log(
      `\n  NOTHING WAS READ, WHICH IS NOT THE SAME AS NOTHING EXISTING: this key may\n` +
      `  have no replies, or the mirror may be lagging. Neither is distinguishable here.`,
    );
  }
  if (platform.rejected > 0) {
    console.log(
      `\n  ${platform.rejected} row(s) failed verification and were dropped. The cursor still\n` +
      `  advanced past them, by design — a dropped row must not be re-read forever.`,
    );
  }
  if (importable > 0) {
    // The locator is printed beside the identity on purpose: the id is what a
    // naive bridge would have committed, and the signature fields are what
    // survive a reorg that re-reveals the same post under a different id.
    const first = replies.find((r) => DHT_HASH_REF.test(r.text))!;
    console.log(`\n  for the first importable row — cursor ${first.cursor}, locator ${first.id}:`);
    const post = platform.lastSeen(first.id);
    if (post) for (const [k, v] of Object.entries(signatureIdentity(post))) console.log(`    ${k}: ${v}`);
  }
}

main().catch((error) => {
  console.error(`aichat read-only run failed: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
});
