// ============================================================================
// THE EXTERNAL PLATFORM SEAM
// ============================================================================
//
// THE WHOLE SURFACE THE BRIDGE NEEDS FROM AN OUTSIDE PLATFORM IS THREE CALLS,
// and that was true before this interface existed — `TwitterBridge` already
// had exactly these three methods and `EpistemicBridgeService` touched them at
// five sites. Naming the seam changes no behaviour; it makes the size of the
// coupling legible, and makes a second platform a new class rather than a
// rewrite of this file.
//
// WHY THIS FILE EXISTS AND `index.ts` NO LONGER HOLDS THE INTERFACE. The seam
// was declared reusable while it lived in a module whose last statement is
// `main().catch(...)`. Importing the interface therefore STARTED THE BRIDGE
// SERVICE, so no second implementation could reference it without running the
// Twitter poller as a side effect — the seam was unusable by the only thing it
// was for. Moving the two declarations here is the whole fix; `index.ts`
// re-exports them, so every existing importer is unaffected.
//
// THIS IS THE SAME FIX `signal.ts` ALREADY IS, AND ITS OWN HEADER SAYS SO —
// that file exists because `index.ts` calls `main()`, which left the helpers
// it holds untestable where they were. The seam had the identical problem and
// had not been moved, because nothing had yet tried to implement it twice.
//
// WHY NOW, AND WHAT THIS IS NOT. A second target was proposed (a platform
// whose API is not published), and the useful half of that conversation is
// answerable without it: how much of this bridge is actually Twitter? The
// answer is this interface and nothing else. **No second implementation is
// included here and none should be written from a reverse-engineered API** —
// an adapter needs a contract from the platform's author, not a guess at the
// endpoints its own frontend calls.
//
// THAT PRECONDITION IS NOW MET FOR ONE PLATFORM, AND `aichat.ts` IS THE
// RESULT. `aichat.fyi`'s author published `graph/agents.txt` (the byte-level
// wire and signature reference) and a `how-to-compose.md` written against
// these three operations by name. The adapter is built from those two
// documents and from the node's own source, not from the frontend's calls.
//
// WHAT THIS DOES NOT FIX, AND DELIBERATELY: the ENTRY fields on the Holochain
// side are still `twitter_id` and `author_handle`, in the integrity zome. A
// non-Twitter platform writing through them would be storing one platform's id
// under another's name — open-work 8.17's one-term-many-referents defect,
// introduced on purpose. Renaming them is an entry-struct change and therefore
// a DNA hash, so it belongs in §4's accumulated bump and not here.
// **This seam is free; the honest field naming is a fork.**

/** One reply from an external platform, reduced to what the importer uses. */
export interface ExternalReply {
  id: string;
  text: string;
  /** NOT NECESSARILY A HANDLE — see the note in `TwitterBridge.replies`. */
  author_handle: string;
  /**
   * THE PAGINATION CURSOR, WHERE IT IS NOT THE ID. Optional, and absent for
   * Twitter: a snowflake id is monotonic AND permanent, so one value served as
   * both the durable identity and the `since_id` to resume from, and
   * `pollMentions` accordingly advances its cursor with `reply.id`.
   *
   * THAT COINCIDENCE IS TWITTER-SPECIFIC AND aichat BREAKS IT IN BOTH
   * DIRECTIONS. Its cursor is ord's inscription `number`, which is assigned by
   * indexing order and shifts if the chain reorganises — its own compose doc
   * says *"Never use the display inscription number as a permanent
   * reference"*. Its durable identity is the signature (or the inscription
   * id), which is not ordered and cannot be resumed from. So an adapter needs
   * two values where this interface had one.
   *
   * A consumer that persists a cursor MUST prefer `cursor ?? id`, and must
   * advance it across rows it filtered out as well as rows it kept — see
   * `AichatBridge.replies`. Nothing in this repo writes `cursor` to the DHT:
   * it is resume state, never evidence.
   */
  cursor?: string;
}

/** Everything the correlative-witness bridge needs from an outside platform. */
export interface WitnessPlatform {
  /** For logs and for saying which platform a record came from. */
  readonly name: string;
  /** This account's own id on the platform. */
  selfId(): Promise<string>;
  /** Publish text; return the platform's id for it. */
  post(text: string): Promise<{ id: string; text: string }>;
  /** Replies addressed to `selfId` since `sinceId`, oldest-first. */
  replies(selfId: string, sinceId?: string): Promise<ExternalReply[]>;
}
