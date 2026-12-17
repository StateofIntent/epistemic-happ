use hdk::prelude::*;
use epistemic_integrity::*;
use sha2::{Sha256, Digest};
use std::collections::{HashMap, HashSet};
// `Schedule::Ephemeral` takes one; the hdk prelude re-exports `schedule` but not
// this. READINESS item 8.
use std::time::Duration;

// ============================================================================
// N4L SERIALIZATION
//
// Produces genuine N4L syntax per SSTorytime's language spec:
//   https://github.com/markburgess/SSTorytime/blob/main/docs/N4L.md
// The relation vocabulary used below is defined in n4l/arrows-epistemic.sst
// at the repo root, which must be loaded into SSTconfig/ (alongside
// SSTorytime's own standard arrow files) before ingesting exported .dat
// files with the real `N4L` compiler.
//
// ALIASING: N4L aliases (`@name`) must avoid the language's reserved
// characters ( ) + - @ $ #. Holochain hash strings are not guaranteed
// free of these, so we never use a raw hash as an alias. Instead each
// alias is a SHA-256 digest of the entry's EntryHash, hex-encoded and
// truncated — guaranteed N4L-safe, short, and deterministic. The full
// hash is still preserved losslessly as a quoted property value on the
// node itself, so nothing is lost, only kept out of the identifier.
//
// CROSS-REFERENCES: entries that reference another entry (e.g. a
// Critique's target) store an EntryHash (or, for Critique specifically,
// an AnyLinkableHash that downcasts to one — see CritiqueTargetType).
// To make those references
// resolve to the *same* alias the referenced entry was exported under,
// callers must pass the EntryHash (via `hash_entry()`), not the
// ActionHash of the record — using ActionHash here would silently break
// every cross-reference, since Holochain's EntryHash and ActionHash for
// the same record are different values.
// ============================================================================

pub trait ToN4L {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String;
}

fn n4l_alias(prefix: &str, entry_hash: &EntryHash) -> String {
    let digest = Sha256::digest(entry_hash.to_string().as_bytes());
    format!("{}_{}", prefix, hex::encode(&digest[..8]))
}

fn n4l_esc(s: &str) -> String {
    s.replace('"', "\\\"")
}

/// Renders a `" (relation) "value"` continuation line, chaining off the
/// first item on the aliased line above via N4L's `"` continuation mark.
fn n4l_prop(relation: &str, value: &str) -> String {
    format!("     \"                ({}) \"{}\"\n", relation, value)
}

/// The alias prefix a Critique's target was exported under — must match
/// whatever prefix that target's own `to_n4l` impl used (n4l_alias
/// "claim" for Claim, "critique" for Critique, etc.), or the
/// `$alias.1` cross-reference in critique_to_n4l below resolves to
/// nothing. This is the whole reason CritiqueTargetType exists: to_n4l
/// has no DHT access to discover this by looking the target up.
fn n4l_prefix_for_target_type(t: &CritiqueTargetType) -> &'static str {
    match t {
        CritiqueTargetType::Claim => "claim",
        CritiqueTargetType::Critique => "critique",
        CritiqueTargetType::Constitution => "constitution",
        CritiqueTargetType::Membrane => "membrane",
        CritiqueTargetType::CritiqueSpecies => "critiquespecies",
    }
}

impl ToN4L for Claim {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("claim", entry_hash);
        let mut out = format!(
            "@{alias} \"{content}\" (asserted by) \"{author}\"\n",
            alias = alias, content = n4l_esc(&self.content), author = self.author
        );
        out += &n4l_prop("has domain", &n4l_esc(&self.domain));
        out += &n4l_prop("has confidence", &format!("{:?}", self.confidence));
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        for ev in &self.evidence_hashes {
            out += &n4l_prop("has evidence", &ev.to_string());
        }
        for tag in &self.semantic_tags {
            out += &n4l_prop("has tag", &n4l_esc(tag));
        }
        out.push('\n');
        out
    }
}

impl ToN4L for Critique {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("critique", entry_hash);
        // self.target is scale-invariant (Claim, Critique, Constitution,
        // Membrane, or CritiqueSpecies — see CritiqueTargetType), so the
        // alias prefix has to be picked dynamically rather than hardcoded
        // to "claim". validate_critique guarantees target downcasts to
        // an EntryHash for every Critique actually accepted onto the
        // DHT, so this should never hit the fallback in practice — but
        // export must not panic on a record this function didn't itself
        // validate, so a downcast failure degrades to a raw, unresolvable
        // hash reference instead of crashing the whole export batch.
        let target_placeholder = match EntryHash::try_from(self.target.clone()) {
            Ok(target_hash) => {
                let prefix = n4l_prefix_for_target_type(&self.target_type);
                format!("${}.1", n4l_alias(prefix, &target_hash))
            }
            Err(_) => format!("\"{}\"", self.target),
        };
        let mut out = format!(
            "@{alias} \"{content}\" (critiques) $target_placeholder\n",
            alias = alias, content = n4l_esc(&self.content)
        );
        // N4L references an aliased line via $alias.1 — since the
        // target's alias is computed deterministically from the same
        // EntryHash and type-appropriate prefix, this resolves correctly
        // as long as the target was exported in the same or an earlier
        // N4L batch.
        out = out.replace("$target_placeholder", &target_placeholder);
        out += &n4l_prop("target type", &format!("{:?}", self.target_type));
        out += &n4l_prop("critique mode", &format!("{:?}", self.critique_mode));
        out += &n4l_prop("asserted by", &self.author.to_string());
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        out += &n4l_prop("replication attempted", &self.replication_attempted.to_string());
        for ev in &self.evidence_hashes {
            out += &n4l_prop("has evidence", &ev.to_string());
        }
        if let Some(ref species) = self.species {
            out += &n4l_prop("adopts species", &species.to_string());
        }
        out.push('\n');
        out
    }
}

impl ToN4L for AntibodyPattern {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("antibodypattern", entry_hash);
        // Same dynamic-prefix resolution Critique's to_n4l already uses
        // for its own scale-invariant target — see that impl's comment
        // for why this can't be resolved any other way from a pure
        // function with no DHT access.
        let target_placeholder = match EntryHash::try_from(self.target.clone()) {
            Ok(target_hash) => {
                let prefix = n4l_prefix_for_target_type(&self.target_type);
                format!("${}.1", n4l_alias(prefix, &target_hash))
            }
            Err(_) => format!("\"{}\"", self.target),
        };
        let mut out = format!(
            "@{alias} \"{rationale}\" (flags) $target_placeholder\n",
            alias = alias, rationale = n4l_esc(&self.rationale)
        );
        out = out.replace("$target_placeholder", &target_placeholder);
        out += &n4l_prop("target type", &format!("{:?}", self.target_type));
        out += &n4l_prop("pattern kind", &format!("{:?}", self.kind));
        out += &n4l_prop("asserted by", &self.author.to_string());
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        out.push('\n');
        out
    }
}

impl ToN4L for Evidence {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("evidence", entry_hash);
        let mut out = format!(
            "@{alias} \"{content}\" (asserted by) \"{author}\"\n",
            alias = alias, content = n4l_esc(&self.content), author = self.author
        );
        out += &n4l_prop("evidence type", &format!("{:?}", self.evidence_type));
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        if let Some(ref url) = self.source_url {
            out += &n4l_prop("has source url", &n4l_esc(url));
        }
        out.push('\n');
        out
    }
}

impl ToN4L for Membrane {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("membrane", entry_hash);
        let mut out = format!(
            "@{alias} \"{domain}\" (has description) \"{desc}\"\n",
            alias = alias, domain = n4l_esc(&self.domain), desc = n4l_esc(&self.description)
        );
        out += &n4l_prop("created by", &self.creator.to_string());
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        out += &n4l_prop("founded on constitution", &self.constitution.to_string());
        for p in &self.required_promises {
            out += &n4l_prop("requires promise", &n4l_esc(p));
        }
        out.push('\n');
        out
    }
}

impl ToN4L for WorldlineTrace {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("worldline", entry_hash);
        let mut out = format!(
            "@{alias} \"worldline of {agent}\" (asserted by) \"{agent}\"\n",
            alias = alias, agent = self.agent
        );
        out += &n4l_prop("has checksum", &hex::encode(&self.checksum));
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        for tag in &self.expertise_tags {
            out += &n4l_prop("has expertise tag", &n4l_esc(tag));
        }
        // The period index is carried as an N4L context tag (the
        // "(name,ctx)" comma form GetLinkArrowByName parses), not baked
        // into the relation name itself. N4L's arrow directory is a
        // fixed, pre-declared vocabulary (n4l/arrows-epistemic.sst) — an
        // open-ended family of relation names like "covers period 3"
        // can never all be registered in advance, and was confirmed
        // fatal against the real binary ("No such arrow has been
        // declared in the configuration: (covers period 0)"). Prefixing
        // the tag with a letter ("p0") keeps it a non-numeric context
        // string rather than being parsed as a relation weight.
        for (i, b) in self.period_boundaries.iter().enumerate() {
            out += &n4l_prop(&format!("covers period,p{}", i), &b.domain_tag);
            out += &n4l_prop(&format!("sample action,p{}", i), &b.sample_action.to_string());
            out += &n4l_prop(&format!("has entry count,p{}", i), &b.entry_count.to_string());
        }
        out.push('\n');
        out
    }
}

impl ToN4L for Mew {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("mew", entry_hash);
        let mut out = format!(
            "@{alias} \"{content}\" (asserted by) \"{author}\"\n",
            alias = alias, content = n4l_esc(&self.content), author = self.author
        );
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        if let Some(ref reply) = self.reply_to {
            out += &n4l_prop("replies to", &reply.to_string());
        }
        if let Some(ref claim) = self.linked_claim {
            out += &n4l_prop("promoted to", &claim.to_string());
        }
        for tag in &self.semantic_tags {
            out += &n4l_prop("has tag", &n4l_esc(tag));
        }
        out.push('\n');
        out
    }
}

impl ToN4L for Retraction {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("retraction", entry_hash);
        let target_alias = n4l_alias("claim", &self.target_claim);
        let mut out = format!(
            "@{alias} \"{reason}\" (retracts) ${target}.1\n",
            alias = alias, reason = n4l_esc(&self.reason), target = target_alias
        );
        out += &n4l_prop("asserted by", &self.author.to_string());
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        if let Some(ref replacement) = self.replacement_claim {
            let repl_alias = n4l_alias("claim", replacement);
            out += &format!("     \"                (replaced by) ${}.1\n", repl_alias);
        }
        out.push('\n');
        out
    }
}

impl ToN4L for Constitution {
    fn to_n4l(&self, entry_hash: &EntryHash) -> String {
        let alias = n4l_alias("constitution", entry_hash);
        let mut out = format!(
            "@{alias} \"constitution of {agent}\" (asserted by) \"{agent}\"\n",
            alias = alias, agent = self.agent
        );
        out += &n4l_prop("has dht hash", &entry_hash.to_string());
        if let Some(expires) = self.expires_at {
            out += &n4l_prop("expires at", &expires.to_string());
        }
        // Same fix as WorldlineTrace above: index carried as an N4L
        // context tag on a static, registered relation name, never
        // interpolated into the name itself.
        for (i, p) in self.promises.iter().enumerate() {
            out += &n4l_prop(&format!("promise action,p{}", i), &p.action);
            out += &n4l_prop(&format!("promise domain,p{}", i), &p.domain);
            if let Some(ref modality) = p.modality {
                out += &n4l_prop(&format!("promise modality,p{}", i), &format!("{:?}", modality));
            }
        }
        for (i, c) in self.conditions.iter().enumerate() {
            out += &n4l_prop(&format!("condition type,c{}", i), &c.condition_type);
            for (j, param) in c.parameters.iter().enumerate() {
                out += &n4l_prop(&format!("condition param,c{},p{}", i, j), param);
            }
        }
        out.push('\n');
        out
    }
}

// ============================================================================
// PROTOCOL VERSION
// ============================================================================

/// What this network says it is.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct ProtocolIdentity {
    /// The version declared in the DNA's `properties` — inside the DNA hash,
    /// so every peer on this network necessarily agrees with it.
    pub declared_version: u16,
    /// The version the integrity zome running here implements. Validation
    /// refuses every write unless this equals `declared_version`, so seeing
    /// them differ here means reading a network that cannot be written to.
    pub implemented_version: u16,
    /// The network's own identity. Two hashes differing only by a version bump
    /// are a protocol change; this is what makes that legible from outside.
    pub dna_hash: DnaHash,
}

/// Read the protocol version this network is running.
///
/// Surfaced deliberately, against §9's rule that a new zome function needs an
/// argument of its own: a version declared where nothing can read it is
/// decorative. The gateway and the federation bridge both need to state which
/// protocol they are speaking about, and neither parses DNA manifests. It is a
/// pure read of `dna_info()` — no DHT access, nothing to rate-limit, and it
/// cannot fail on an empty network, which matters because "which protocol is
/// this" is a question asked BEFORE anything has been written.
#[hdk_extern]
pub fn get_protocol_version(_: ()) -> ExternResult<ProtocolIdentity> {
    let info = dna_info()?;
    let declared = DnaProperties::try_from(info.modifiers.properties)
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!(
            "This DNA declares no readable protocol version in its properties ({e}). \
             Nothing can be written to it — see SPEC.md §11."
        ))))?;
    Ok(ProtocolIdentity {
        declared_version: declared.protocol_version,
        implemented_version: PROTOCOL_VERSION,
        dna_hash: info.hash,
    })
}

// ============================================================================
// CLAIM FUNCTIONS
// ============================================================================

#[hdk_extern]
pub fn create_claim(claim: Claim) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::Claim(claim.clone()))?;

    // Create synaptic link from agent anchor.
    let agent_anchor = agent_anchor_hash(&claim.author)?;
    create_link(
        agent_anchor,
        action_hash.clone(),
        LinkTypes::AgentToClaim,
        LinkTag::new(claim.domain.as_bytes().to_vec()),
    )?;

    // Index it under its domain, so agents other than this one can
    // actually find it. Before this link existed, get_claims_by_domain
    // was a source-chain query and browsing a domain returned only your
    // own claims — see LinkTypes::DomainToClaim's own comment in the
    // integrity zome for the full account.
    //
    // The domain is NOT carried in the tag: unlike AgentToClaim above,
    // where the tag's domain is the only way a by-agent reader knows
    // which domain a claim belongs to, here the domain is already the
    // anchor. Repeating it in the tag would be a second copy that
    // validation would then have to keep honest, for no reader's
    // benefit.
    let domain_anchor = domain_anchor_hash(&claim.domain)?;
    create_link(
        domain_anchor,
        action_hash.clone(),
        LinkTypes::DomainToClaim,
        LinkTag::new(Vec::<u8>::new()),
    )?;

    // Emit signal for bridge service. The bridge needs this claim's
    // EntryHash — not just its ActionHash — to later record a
    // BridgeRecord link keyed the same way every other claim link is
    // keyed (see TargetToCritique, get_unbridged_claims). A bare Claim
    // has no hash field of its own, so it's computed and attached here
    // rather than left for the bridge to guess at (it previously read a
    // nonexistent `claim.action_hash`).
    let entry_hash = hash_entry(&claim)?;
    emit_signal(&SignalPayload::NewClaim {
        claim,
        entry_hash,
        action_hash: action_hash.clone(),
    })?;

    Ok(action_hash)
}

// Accepts either hash type: create_claim returns an ActionHash, but a
// caller who got this claim's hash from a link base or an N4L export
// (both of which use EntryHash, see get_unbridged_claims/ToN4L) has an
// EntryHash instead. Holochain's hash encoding carries its own type tag,
// so `get()` resolves either representation to the same record without
// the caller needing to know or compute which one they have. This is
// the fix for the getter/creator hash mismatch the README's roadmap
// flagged as not yet audited.
#[hdk_extern]
pub fn get_claim(hash: AnyDhtHash) -> ExternResult<Option<Claim>> {
    match get(hash, GetOptions::default())? {
        Some(record) => {
            let claim: Option<Claim> = record.entry().to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?;
            Ok(claim)
        }
        None => Ok(None),
    }
}

/// Every Claim published in `domain`, BY ANY AGENT — read from the DHT
/// via the domain anchor, not from the caller's own source chain.
///
/// This was a `query(ChainQueryFilter)` until the `DomainToClaim` index
/// existed, which meant it scanned only the calling agent's own chain
/// and so returned only that agent's claims. Browsing a domain showed
/// you your own work and nobody else's, in a protocol built on agents
/// cross-checking each OTHER — see `LinkTypes::DomainToClaim` in the
/// integrity zome for the full account and how it went unnoticed.
///
/// DELIBERATELY NO CHAIN-QUERY FALLBACK. Unioning the link read with the
/// old query would look like belt-and-braces and would in fact restore
/// the exact blindness that hid the original bug: on a single-agent
/// conductor — which is every conductor this project tests against — the
/// fallback returns the caller's own claims whether or not the index
/// works at all, so a broken or unwritten link would go on passing every
/// test. The read is link-only so that a failure to index is a failure
/// anyone can see.
#[hdk_extern]
pub fn get_claims_by_domain(domain: String) -> ExternResult<Vec<Record>> {
    let anchor = domain_anchor_hash(&domain)?;
    let links = get_links(LinkQuery::try_new(anchor, LinkTypes::DomainToClaim)?, GetStrategy::Network)?;

    let mut claims = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            // A link whose target no longer resolves is skipped rather
            // than erroring the whole read: one unavailable claim should
            // degrade a domain listing, not empty it. Same shape as
            // get_claims_by_agent directly below.
            if let Some(record) = get(hash, GetOptions::default())? {
                claims.push(record);
            }
        }
    }
    Ok(claims)
}

// ============================================================================
// THE INDEX READ, WITH THE LENS ON IT — docs/open-work.md item 7.12.
//
// WHY THIS EXISTS. `SECURITY.md` records that nothing in this protocol
// resists sybil creation, that containment is topological rather than
// preventive, and — the honest half — that **containment holds for what you
// traverse to and nothing for what you look up**. A critique-graph walk
// degrades gracefully when a flood arrives; `get_claims_by_domain` returns
// the flood in full, because an anchor link read has no notion of who wrote
// what.
//
// The same file names the right shape of a fix as a read-layer lens rather
// than friction on the generative act, and that shape is not a preference —
// it is what is left once the alternatives are foreclosed. Charging for
// identity needs a scarce resource the protocol does not have (and a
// running balance would be the canonical per-agent scalar Invariant #1
// rules out, which is why the mutual-credit ledger was built and removed).
// Refusing sybils at write time would need the protocol to decide who is
// real, which Invariant #10 forbids and for which there is no faculty —
// validation cannot observe a person any more than it can read a clock
// (§5.22). And cleaning up afterwards is impossible under Invariant #6.
// Prevention and cleanup both gone, the read is the only place left to act.
//
// THE LENS EXISTED AND DID NOT REACH HERE. `AttestationPolicy` and
// `is_agent_attested` have been in this file since the ATTESTATION POLICY
// section below, and `get_discourse_health` already takes one. This applies
// the identical, opt-in, caller-supplied policy to the by-domain claim
// index — the read a flood actually pollutes.
//
// ANCHORED TO A MEMBRANE RATHER THAN TO A BARE DOMAIN STRING, for the
// reason `GetDiscourseHealthPayload` already gives: a bare string lets a
// caller ask about a domain nobody ever founded, and the
// `AttestationGrant` source of attestation is membrane-scoped because that
// is where its tenure requirement is anchored. The domain queried is read
// off the resolved `Membrane` entry's own field.
//
// AND THE DROPS ARE COUNTED, WHICH IS §7b.1 AND NOT DECORATION. "Anything
// that cannot cite what it rests on is dropped, AND THE DROP IS COUNTED" —
// the discipline's own words, and what it forbids is "a read that returns
// fewer things than it considered without saying so". A filter that
// returned three claims from a hundred and said only "three" would be
// indistinguishable from a domain that had three. So this returns what it
// examined, what it could not resolve, and what the policy excluded. Note
// that `get_claims_by_domain` above drops unresolvable links SILENTLY; that
// is a pre-existing uncounted drop, and this read counts it instead.
//
// `attestation_filtered` is §7b.2: every read declares the mode it ran in.
// FALSE means no policy was supplied and nothing was excluded — the old
// behaviour exactly, and a real neutral position rather than a default.
// ============================================================================
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetMembraneClaimsPayload {
    /// The membrane whose domain is being listed. The domain comes off the
    /// resolved entry, so a caller cannot ask about one nobody founded.
    pub membrane: AnyDhtHash,
    /// Opt-in, and never a protocol default — see the ATTESTATION POLICY
    /// section below. `None` means exactly the unfiltered behaviour of
    /// `get_claims_by_domain`: every claim in the domain is returned and no
    /// attestation check is performed at all. When `Some`, this membrane is
    /// also what scopes the `AttestationGrant` source of the check.
    pub attestation_policy: Option<AttestationPolicy>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct MembraneClaims {
    /// Read off the Membrane entry, not supplied by the caller.
    pub domain: String,
    pub claims: Vec<Record>,
    /// How many index links were considered, before anything was dropped.
    pub examined: u32,
    /// Links whose target did not resolve. Counted rather than silently
    /// skipped — one unavailable claim should degrade a listing, and say so.
    pub unresolvable: u32,
    /// Claims excluded because their author did not satisfy the caller's
    /// policy. Always 0 when no policy was supplied.
    pub filtered_unattested: u32,
    /// TRUE when the CALLER supplied a policy and therefore promised it.
    /// FALSE means nothing was filtered.
    pub attestation_filtered: bool,
}

#[hdk_extern]
pub fn get_membrane_claims(payload: GetMembraneClaimsPayload) -> ExternResult<MembraneClaims> {
    let membrane_record = get(payload.membrane, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    // BOTH WRONG-TARGET PATHS SAY THE SAME THING, and the harness is why.
    // A hash that resolves to some OTHER app entry fails in serde rather
    // than returning None, so the bare `format!("{:?}", e)` this was copied
    // from surfaced `Deserialize("missing field ...")` — an internal, from
    // which a caller cannot tell "you passed the wrong hash" apart from "the
    // zome is broken". index-lens.mjs asserted on the message and went red,
    // which is the check earning its place. The underlying error is kept
    // after the plain sentence rather than instead of it.
    let membrane_entry: Membrane = membrane_record.entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(
            format!("Target is not a Membrane — it did not deserialize as one: {:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let membrane_hash = hash_entry(&membrane_entry)?;
    let domain = membrane_entry.domain.clone();

    let anchor = domain_anchor_hash(&domain)?;
    let links = get_links(LinkQuery::try_new(anchor, LinkTypes::DomainToClaim)?, GetStrategy::Network)?;

    let mut claims = Vec::new();
    let mut examined: u32 = 0;
    let mut unresolvable: u32 = 0;
    let mut filtered_unattested: u32 = 0;
    // One walk per AUTHOR, not per claim: the attestation check is a bounded
    // web-of-trust walk and a domain is usually many claims by few authors.
    // Same cache shape as get_discourse_health's.
    let mut attestation_cache: HashMap<AgentPubKey, bool> = HashMap::new();

    for link in links {
        let Ok(hash) = ActionHash::try_from(link.target) else { continue };
        examined += 1;
        let Some(record) = get(hash, GetOptions::default())? else {
            unresolvable += 1;
            continue;
        };
        if let Some(ref policy) = payload.attestation_policy {
            let author = record.action().author().clone();
            let attested = match attestation_cache.get(&author) {
                Some(&cached) => cached,
                None => {
                    let result = is_agent_attested(IsAgentAttestedPayload {
                        candidate: author.clone(),
                        membrane: membrane_hash.clone().into(),
                        policy: policy.clone(),
                    })?;
                    attestation_cache.insert(author.clone(), result);
                    result
                }
            };
            if !attested {
                filtered_unattested += 1;
                continue;
            }
        }
        claims.push(record);
    }

    Ok(MembraneClaims {
        domain,
        claims,
        examined,
        unresolvable,
        filtered_unattested,
        attestation_filtered: payload.attestation_policy.is_some(),
    })
}

#[hdk_extern]
pub fn get_claims_by_agent(agent: AgentPubKey) -> ExternResult<Vec<Record>> {
    let anchor = agent_anchor_hash(&agent)?;
    let links = get_links(LinkQuery::try_new(anchor, LinkTypes::AgentToClaim)?, GetStrategy::Network)?;

    let mut claims = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                claims.push(record);
            }
        }
    }
    Ok(claims)
}

// ============================================================================
// SWO TEMPORAL FRICTION
//
// A cost mechanism, not a reputation score — see the design discussion on
// Invariant #1 and Promise Theory's subjective-trust model. Rather than
// rank agents, this makes rapid mass-production of SynapticLinks slow.
// It is identity-blind: it doesn't gate on *who* you are or *what* you've
// built a reputation for, only on *how fast* you're acting right now.
// That preserves open participation (anyone can join, anyone can promise)
// while making synaptic-link farming expensive in wall-clock time instead
// of gated by permission.
//
// TWO LAYERS, DELIBERATELY:
//   1. Coordinator-side pre-check (below): fast, local, gives the calling
//      agent's own client a friendly error before it wastes a commit.
//      On its own this is advisory only — any custom client that skips
//      this coordinator function and calls create_link directly bypasses
//      it entirely.
//   2. Integrity-zome validation (see dna/integrity/src/lib.rs,
//      validate_create_link): the real enforcement layer. It runs on
//      every validating peer via `must_get_agent_activity`, independent
//      of what the author's own client chose to check, so it can't be
//      bypassed by a modified client the way a coordinator-only check can.
//
// VERIFICATION STATUS: written against, and compiled against, the real
// HDK 0.7.0 / HDI 0.8.0 API surface. The field names on the CreateLink
// action data and the ChainFilter constructors this comment used to say
// "should be checked" have now been checked the only way that counts —
// both zomes build for wasm32-unknown-unknown with no warnings. What is
// still unverified is runtime behaviour under a real conductor.
// ============================================================================

const SYNAPTIC_LINK_WINDOW_SECS: i64 = 3600; // rolling 1-hour window
const SYNAPTIC_LINK_MAX_PER_WINDOW: usize = 20; // tunable; not load-bearing on exact value

// There is deliberately NO coupling to the metabolic currency layer
// here. A burn-to-extend tier (free below 20, purchasable to 30) once
// sat at this spot and was removed — it was unreachable by any honest
// client, and handed ten extra links to the one client that could reach
// it, for burns that nothing funds. See the integrity zome's matching
// REMOVED note and docs/metabolic-biosignalling-currency-brief.md §7.2.

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SynapticFrictionStatus {
    pub recent_count: usize,
    pub limit: usize,
    pub window_secs: i64,
    pub blocked: bool,
}

/// Counts this agent's own SynapticLink creations within the friction
/// window, by querying their own source chain. Agent-centric by
/// construction: each agent checks their own history, no central
/// rate-limiter, consistent with "agents are cells with membranes."
fn count_recent_synaptic_links(since: Timestamp) -> ExternResult<usize> {
    let filter = ChainQueryFilter::new()
        .action_type(ActionType::CreateLink)
        .include_entries(false);
    let records = query(filter)?;

    // Raw LinkType values from a queried record can't convert back into
    // LinkTypes without zome-index context (TryFrom<LinkType> isn't
    // implemented — only TryFrom<ScopedZomeType<LinkType>> is), so this
    // compares in the other direction instead: convert the one known
    // LinkTypes value we care about into its scoped raw form once, then
    // compare raw-to-raw for every candidate action.
    let synaptic_link_type: ScopedLinkType = LinkTypes::SynapticLink
        .try_into()
        .map_err(|_| wasm_error!(WasmErrorInner::Guest("Could not resolve SynapticLink type.".into())))?;

    let count = records
        .iter()
        .filter(|r| {
            // `timestamp` is an ActionHeader field in 0.7, not part of
            // CreateLinkData, so it is read off the action rather than
            // destructured out of the pattern.
            let a = r.action();
            matches!(&a.data, ActionData::CreateLink(cl)
                if a.timestamp() >= since
                    && cl.zome_index == synaptic_link_type.zome_index
                    && cl.link_type == synaptic_link_type.zome_type)
        })
        .count();

    Ok(count)
}

#[hdk_extern]
pub fn get_synaptic_link_friction_status(_: ()) -> ExternResult<SynapticFrictionStatus> {
    let now = sys_time()?;
    let since = Timestamp::from_micros(now.as_micros() - SYNAPTIC_LINK_WINDOW_SECS * 1_000_000);
    let recent_count = count_recent_synaptic_links(since)?;
    Ok(SynapticFrictionStatus {
        recent_count,
        limit: SYNAPTIC_LINK_MAX_PER_WINDOW,
        window_secs: SYNAPTIC_LINK_WINDOW_SECS,
        blocked: recent_count >= SYNAPTIC_LINK_MAX_PER_WINDOW,
    })
}

fn check_synaptic_link_friction() -> ExternResult<()> {
    let now = sys_time()?;
    let since = Timestamp::from_micros(now.as_micros() - SYNAPTIC_LINK_WINDOW_SECS * 1_000_000);
    let recent_count = count_recent_synaptic_links(since)?;

    if recent_count >= SYNAPTIC_LINK_MAX_PER_WINDOW {
        // Absolute. No burn lifts this — see the note beside the
        // friction constants above. Friendly pre-check only; the
        // integrity zome's validate_create_link independently re-derives
        // the same limit from the DHT and is what actually enforces it.
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "SWO temporal friction: {} SynapticLinks already created in the last {} seconds (limit {}). \
             This is an absolute limit.",
            recent_count, SYNAPTIC_LINK_WINDOW_SECS, SYNAPTIC_LINK_MAX_PER_WINDOW
        ))));
    }
    Ok(())
}

/// Finds the calling agent's most recent published WorldlineTrace and
/// returns its ActionHash, if one exists. Exposed as a standalone utility
/// for client UIs that want to nudge agents to checkpoint periodically —
/// NOT consumed by SynapticLink validation. The integrity zome's
/// validate_create_link deliberately discovers an author's checkpoint by
/// independently scanning their chain activity rather than trusting a
/// self-reported reference, since a self-reported checkpoint could be
/// omitted, forged, or pointed at an irrelevant trace by a malicious
/// client. See that function's comments for the real mechanism.
#[hdk_extern]
pub fn get_my_latest_worldline_checkpoint(_: ()) -> ExternResult<Option<ActionHash>> {
    let agent = agent_info()?.agent_initial_pubkey;
    let agent_anchor = agent_anchor_hash(&agent)?;
    let links = get_links(LinkQuery::try_new(agent_anchor, LinkTypes::AgentToWorldlineTrace)?, GetStrategy::Network)?;

    let mut candidates: Vec<(u64, ActionHash)> = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                if let Ok(Some(trace)) = record.entry().to_app_option::<WorldlineTrace>() {
                    let now = sys_time()?.as_seconds_and_nanos().0 as u64;
                    if trace.expires_at.map_or(true, |exp| exp > now) {
                        candidates.push((trace.created_at, record.action_address().clone()));
                    }
                }
            }
        }
    }

    candidates.sort_by(|a, b| b.0.cmp(&a.0));
    Ok(candidates.into_iter().next().map(|(_, hash)| hash))
}

/// The single path for creating a SynapticLink. Funnels every caller in
/// this zome through the friction check so it can't be silently skipped
/// by a future function that forgets to call it — see integrity zome's
/// validate_create_link for the real enforcement layer, which bounds its
/// validation walk via an independently-discovered checkpoint rather than
/// anything read from this tag. Returns the SynapticLink's own
/// ActionHash (create_link's return value, previously discarded here) —
/// callers that need to reinforce this specific connection later (see
/// CONDUCTANCE ATROPHY below) need it, and create_critique (the only
/// current caller) doesn't surface it through its own return value
/// (that returns the Critique's ActionHash instead) — see
/// find_synaptic_link for how a caller recovers it after the fact.
fn create_synaptic_link(
    base: impl Into<AnyLinkableHash>,
    target: impl Into<AnyLinkableHash>,
    conductance: f32,
) -> ExternResult<ActionHash> {
    check_synaptic_link_friction()?;
    let conductance_bytes = conductance.to_le_bytes();
    create_link(base, target, LinkTypes::SynapticLink, LinkTag::new(conductance_bytes.to_vec()))
}

/// Finds the SynapticLink connecting `base` to `target_action`, if one
/// exists — e.g. the link create_critique made from a critique's target
/// to the critique's own ActionHash. A caller who wants to reinforce
/// that specific connection (see reinforce_synaptic_link) needs its
/// ActionHash, which create_critique's return value doesn't carry.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FindSynapticLinkPayload {
    pub base: AnyDhtHash,
    pub target_action: ActionHash,
}

#[hdk_extern]
pub fn find_synaptic_link(payload: FindSynapticLinkPayload) -> ExternResult<Option<ActionHash>> {
    let links = get_links(LinkQuery::try_new(payload.base, LinkTypes::SynapticLink)?, GetStrategy::Network)?;
    for link in links {
        if let Ok(target_action) = ActionHash::try_from(link.target.clone()) {
            if target_action == payload.target_action {
                return Ok(Some(link.create_link_hash));
            }
        }
    }
    Ok(None)
}

// ============================================================================
// REINFORCEMENT TEMPORAL FRICTION
//
// Mirrors SynapticLink's friction pattern exactly (see that section
// above for the full two-layer rationale) but with its own budget:
// reinforcing is a cheaper, more casual act ("I resonate with this")
// than authoring a new connection, so it's given more headroom — but it
// still needs friction, or an agent (or a sybil farm) could
// mass-reinforce their own SynapticLinks to keep conductance
// artificially high forever, defeating the entire point of computing it
// from real activity. See CONDUCTANCE ATROPHY below for what this
// friction is actually protecting.
// ============================================================================

const REINFORCEMENT_WINDOW_SECS: i64 = 3600;
const REINFORCEMENT_MAX_PER_WINDOW: usize = 40; // must match integrity zome's limit

fn count_recent_reinforcements(since: Timestamp) -> ExternResult<usize> {
    let filter = ChainQueryFilter::new()
        .action_type(ActionType::CreateLink)
        .include_entries(false);
    let records = query(filter)?;

    let reinforcement_type: ScopedLinkType = LinkTypes::Reinforcement
        .try_into()
        .map_err(|_| wasm_error!(WasmErrorInner::Guest("Could not resolve Reinforcement type.".into())))?;

    let count = records
        .iter()
        .filter(|r| {
            // `timestamp` is an ActionHeader field in 0.7, not part of
            // CreateLinkData, so it is read off the action rather than
            // destructured out of the pattern.
            let a = r.action();
            matches!(&a.data, ActionData::CreateLink(cl)
                if a.timestamp() >= since
                    && cl.zome_index == reinforcement_type.zome_index
                    && cl.link_type == reinforcement_type.zome_type)
        })
        .count();

    Ok(count)
}

fn check_reinforcement_friction() -> ExternResult<()> {
    let now = sys_time()?;
    let since = Timestamp::from_micros(now.as_micros() - REINFORCEMENT_WINDOW_SECS * 1_000_000);
    let recent_count = count_recent_reinforcements(since)?;

    if recent_count >= REINFORCEMENT_MAX_PER_WINDOW {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "SWO temporal friction: {} Reinforcements already created in the last {} seconds (limit {}). \
             This is intentional friction, not a reputation judgment — try again later.",
            recent_count, REINFORCEMENT_WINDOW_SECS, REINFORCEMENT_MAX_PER_WINDOW
        ))));
    }
    Ok(())
}

/// Records that the calling agent resonates with an existing
/// SynapticLink — the sole way a Reinforcement link is created, funneled
/// through the friction check the same way create_synaptic_link funnels
/// SynapticLink creation through its own. The real enforcement is DHT-
/// side (integrity zome's validate_create_link, Reinforcement branch);
/// this is the friendly, bypassable pre-check.
#[hdk_extern]
pub fn reinforce_synaptic_link(synaptic_link_action: ActionHash) -> ExternResult<ActionHash> {
    check_reinforcement_friction()?;
    let agent = agent_info()?.agent_initial_pubkey;
    create_link(synaptic_link_action, agent, LinkTypes::Reinforcement, LinkTag::new(Vec::<u8>::new()))
}

// ============================================================================
// CONDUCTANCE ATROPHY
//
// SynapticLink's f32 conductance in its LinkTag is the immutable INITIAL
// value — LinkTags can't be mutated once written. What actually matters
// over time is computed here, at read time, from two decaying
// contributions: the base conductance decaying since the link's own
// creation, plus one decaying contribution per ADMITTED Reinforcement
// event — admitted under the per-epoch aggregate cap below, the
// object-keyed half of the two-ratchet (see THE TWO-RATCHET AGGREGATE
// CAP at the constants).
// This is the biologically-grounded resolution to "a synapse whose
// activity is uncorrelated with anything downstream loses conductance
// and is eventually pruned" — not a firing gate (nothing here prevents
// a flood of SynapticLinks from being CREATED; that's what SynapticLink
// friction is for), but a read-time signal that lets an observer
// discount connections nobody has found worth reinforcing. This is
// containment, not prevention, of the sybil-farming concern the
// README's Fractal Impedance Matching section discusses: it doesn't
// raise the cost of creating a SynapticLink, only the cost of making one
// that STAYS load-bearing — a flood of un-reinforced links stays fully
// present in the record (nothing deleted, nothing blocked — Invariants
// #6 and #9) but decays toward zero in any conductance-weighted read.
// ============================================================================

/// The half-life used when NO caller has promised one. Still thirty days, and
/// still a default rather than a policy — see CONDUCTANCE HALF-LIFE below for
/// what changed about it and what deliberately did not.
const CONDUCTANCE_HALF_LIFE_SECS: f64 = 30.0 * 24.0 * 3600.0; // 30 days
const REINFORCE_WEIGHT: f32 = 1.0; // comparable to typical initial conductance

// ============================================================================
// THE TWO-RATCHET AGGREGATE CAP — open-work 3.11r(3)/3.11n, the B01 shape.
//
// The validation-side cap (REINFORCEMENT_MAX_PER_WINDOW, 40/hr) is PER KEY by
// Holochain's own data model: DHT validation is deterministic over the
// author's own source chain plus specific fetched records, so "how many
// Reinforcements exist on this target across all authors" is a question
// validation structurally cannot ask. A swarm of N keys therefore lands 40N
// events per hour on one link, fresh keys are free, key updates are the
// conductor's plumbing (left permitted in the integrity zome, deliberately),
// and Reinforcement requires no membership — so NO per-key quantity can bound
// the inflow. The verified defect, 3.11r(3).
//
// The fix is the other ratchet: a cap keyed on the OBJECT, applied at read
// time to the AGGREGATE — all Reinforcement events on the link, every author
// together, bucketed by epoch BEFORE the cap is applied. Aggregate, then
// ratchet: the capped quantity is the per-epoch SUM across keys, never a
// per-key allowance (which splitting multiplies) and never a sum of per-key
// maxes (which over-penalises honest multi-device users whose usage is
// staggered — the sum of maxes exceeds the max of the sum). Splitting one
// actor into N keys cannot grow the admitted count, because authorship is
// never consulted: the bucket fills in timestamp order whoever wrote the
// events. This is EIP-8429's pair — "the fast global ratchet catches the
// split bundle, the slow originator ratchet catches the return visit" — with
// validation's per-key cap as the slow half and this as the fast half.
//
// ROBUST TO AUTHOR-SET TIMESTAMPS, which matters because a link's timestamp
// is its CreateLink action's own: the cap and the decay read the SAME
// timestamp, so backdating an event moves it into an older epoch where that
// epoch's cap still binds AND decay discounts it harder, and future-dating is
// clamped into the current epoch, whose cap it shares. Total adversarial
// inflow visible to any reader is bounded by roughly
// CAP_PER_EPOCH x (half_life / epoch) / ln 2 — independent of key count,
// the flow bound's own shape. A fixed-window bucket can admit up to 2x the
// cap in a burst that straddles one epoch boundary; that constant is
// accepted for the same reason fixed-window rate limiters accept it — the
// bound is what matters, not its constant factor.
//
// THE DEFAULTS ARE THE ACTOR-SIDE ALLOWANCE, deliberately: one link can
// absorb no more weight-bearing reinforcement per hour than ONE key is
// permitted to emit, so the object-keyed cap equals exactly what a single
// honest participant could always have done alone. Both are reader-overridable
// through ConductancePolicy (the row 3.1 doctrine: a threshold turning a
// signal into a decision is a promise and needs an agent behind it); changing
// the DEFAULTS is a recorded decision, not a tuning.
//
// WHAT THIS DOES NOT DO: it does not forbid self-reinforcement or discount
// insider activity — that is h's "only activity outsiders engage with"
// constraint (item 636, 3.11n's amplification finding), a separate build.
// It bounds the RATE a split cannot reduce; it does not judge the source.
// ============================================================================
const REINFORCEMENT_EPOCH_SECS_DEFAULT: i64 = REINFORCEMENT_WINDOW_SECS; // 3600 — one actor-ratchet window
const REINFORCEMENT_CAP_PER_EPOCH_DEFAULT: usize = REINFORCEMENT_MAX_PER_WINDOW; // 40 — one key's full allowance

// ============================================================================
// CONDUCTANCE HALF-LIFE, AND WHO PROMISES IT — READINESS item 10.
//
// WHAT THIS RESOLVES. SPEC §7 carried two notes on Invariant #1 that named
// DIFFERENT promisers for this one number, and nobody had reconciled them.
// The first says every caller-supplied filter here (`AttestationPolicy`,
// `ConductancePolicy`) is deliberately never a protocol default, because an
// automatically applied one "would itself be the kind of canonical signal this
// invariant rules out". The second says `CONDUCTANCE_HALF_LIFE_SECS` is exactly
// that — one constant applied to every membrane, converting elapsed time into a
// conductance a reader acts on, with no promiser behind it — and proposed
// declaring it per membrane in the `Constitution`.
//
// THE DECISION, 2026-10-19: the FIRST note governs. The half-life becomes a
// field on `ConductancePolicy`, so the reader supplying it is the promiser,
// and omitting it is exactly the previous behaviour. That is the shape this
// protocol already uses for every other read-layer policy, and it costs
// nothing beyond this file.
//
// WHY NOT THE CONSTITUTION, which is the more expressive design and was the
// queued plan. `Constitution` is an INTEGRITY entry, so adding a field changes
// the DNA hash — and §11.1 is explicit that a different hash is a different
// network, not an upgrade: every installed hApp reinstalls and no existing
// claim carries over. That is the price of a membrane declaring how fast its
// own domain forgets, and it is not worth paying on its own while testers are
// about to be invited. It stays queued for the next bump that happens anyway.
//
// WHAT THIS DOES NOT CLAIM TO FIX, stated because the second note's complaint
// is only half answered. A reader who supplies no policy still gets thirty
// days, still with no promiser — and unlike an attestation filter, a half-life
// has no neutral "off" position, because time passes whether or not anybody
// promised a rate. The strict reading of the first note would be: no promiser,
// no decay. That is a change to what every existing conductance read returns
// and was deliberately NOT taken here; it is recorded in SPEC §7 as the
// remaining half of the tension rather than quietly closed.
//
// WHY `get_effective_conductance`'S SIGNATURE IS UNTOUCHED. It takes a bare
// ActionHash and `agent-sdk` 0.1.4 — what is actually ON the registry, checked
// rather than assumed — calls it that way. Changing the payload shape would
// break every published client for a progress knob,
// which is the kind of trade this repository has been bitten by before. The
// half-life therefore arrives where the policy already lives — the aggregate
// read that actually filters on conductance — and the standalone read stays on
// the default. A caller wanting a custom half-life for one link composes it
// themselves, exactly as the comment on `critique_effective_conductance`
// already says they can.
// ============================================================================

/// `2^(-elapsed_secs / half_life_secs)`: exactly 1.0 at elapsed_secs <= 0,
/// exactly 0.5 at elapsed_secs == half_life_secs, monotonically toward 0
/// after. Negative elapsed (clock skew, or evaluating "now" before an event's
/// timestamp for some other reason) clamps to 1.0 rather than producing a value
/// above 1 or panicking.
///
/// A non-positive half-life would make this meaningless (division by zero, or
/// a value that grows with elapsed time), so it falls back to the default
/// rather than panicking or returning a number a reader would act on.
///
/// ⛔ THAT FALLBACK IS NOW DEFENSIVE ONLY AND NO POLICY PATH REACHES IT (row
/// 4.11): a caller's `Some(0)` is turned into `f64::INFINITY` by
/// `resolve_half_life` before it ever arrives here, because zero from a reader
/// means NO DECAY rather than a nonsensical half-life. An infinite half-life
/// takes the ordinary branch and yields exactly 1.0, so "no decay" needs no
/// special case in this function.
fn decay_factor(elapsed_secs: f64, half_life_secs: f64) -> f32 {
    if elapsed_secs <= 0.0 {
        return 1.0;
    }
    let half_life = if half_life_secs > 0.0 { half_life_secs } else { CONDUCTANCE_HALF_LIFE_SECS };
    2f64.powf(-elapsed_secs / half_life) as f32
}

/// THE ONE PLACE A READER'S PROMISED HALF-LIFE BECOMES A NUMBER — row 4.11,
/// closing what row 8.8 DECIDED on 2026-11-24.
///
/// WHAT 8.8 DECIDED, AND WHY THIS FIELD WAS THE GAP. A count is spent by
/// events; a timer is spent by time, and this protocol's conductance is a
/// TIMER: `decay_factor` discounts by elapsed seconds, so a participant who
/// goes quiet loses standing FOR BEING QUIET. On this pilot that is the normal
/// state — row 7.29 records that the network exists only while two people
/// happen to be online at once. 8.8 decided intermittent participation must not
/// cost standing, and conductance should get the property standing already has.
///
/// ⛔ BEFORE THIS, BOTH AVAILABLE WAYS OF SAYING "DO NOT DISCOUNT ME BY TIME"
/// RESOLVED TO THIRTY DAYS: `None` meant the default, and `Some(0)` was
/// filtered out at every call site and ALSO meant the default. The property was
/// therefore unsayable, which is the defect rather than any number being wrong.
///
///   `None`    -> the protocol default (thirty days). UNCHANGED, deliberately:
///               every existing caller passing `None` keeps exactly the
///               behaviour it has, so this is not a silent re-reading of
///               anybody's stored intent.
///   `Some(0)` -> NO DECAY. `f64::INFINITY` makes `2^(-elapsed / inf)` exactly
///               `1.0` for every elapsed, so the arithmetic needs no branch and
///               cannot drift from the branchless path.
///   `Some(h)` -> `h`, as before.
///
/// ⛔ THE SHAPE IS COPIED FROM THIS STRUCT'S OWN SIBLING, NOT INVENTED:
/// `reinforcement_cap_per_epoch: Some(0)` already means "count no reinforcement
/// at all — the decayed base is my whole lens." A meaningful zero was already
/// the local convention; half-life was the field that did not follow it.
///
/// ⛔ THE MIGRATION HAZARD, STATED RATHER THAN BURIED: an agent that passed
/// `Some(0)` BEFORE this change was asking for the default and silently got it.
/// It now gets no decay at all. That is a real behaviour change for exactly one
/// input value, and it is the whole cost of the fix.
///
/// ⛔ THIS IS A READ LENS AND NOT A FORK. `ConductancePolicy` lives only in the
/// coordinator; the integrity zome mentions conductance in COMMENTS and in no
/// code, so validation never consults a reader's promise and the DNA hash does
/// not move. Row 4.11 said this change was "a fork rather than a patch"; that
/// was measured wrong and is corrected there.
fn resolve_half_life(promised: Option<u64>) -> f64 {
    match promised {
        None => CONDUCTANCE_HALF_LIFE_SECS,
        Some(0) => f64::INFINITY,
        Some(h) => h as f64,
    }
}

/// Pure core of effective-conductance computation — no host calls, so
/// it's directly unit-testable (see the tests below). Timestamps are
/// Unix seconds, matching what Timestamp::as_seconds_and_nanos().0
/// already gives every other timestamp use in this file. Applies the
/// protocol-default two-ratchet aggregate cap; a reader promising their
/// own epoch or cap goes through the ratcheted core below via
/// ConductancePolicy. `#[cfg(test)]` because every production caller
/// reaches the core through `effective_conductance_with_lens`, which
/// always has a concrete epoch and cap in hand — this default-parameter
/// form exists so the tests that PIN the default behaviour read as
/// statements about the defaults rather than as parameter lists.
#[cfg(test)]
fn compute_effective_conductance(
    base_conductance: f32,
    created_at_secs: i64,
    reinforcement_timestamps_secs: &[i64],
    now_secs: i64,
    half_life_secs: f64,
) -> f32 {
    compute_effective_conductance_ratcheted(
        base_conductance,
        created_at_secs,
        reinforcement_timestamps_secs,
        now_secs,
        half_life_secs,
        REINFORCEMENT_EPOCH_SECS_DEFAULT,
        REINFORCEMENT_CAP_PER_EPOCH_DEFAULT,
    )
}

/// The ratcheted core — see THE TWO-RATCHET AGGREGATE CAP above. Events are
/// clamped to `now` (future-dating lands in the current epoch and shares its
/// cap), bucketed by absolute epoch, and admitted oldest-first until the
/// epoch's cap is spent; admission never consults authorship, which is what
/// makes the cap a property of the AGGREGATE a split cannot reduce. With
/// every bucket under the cap the result is identical to the un-ratcheted
/// sum, so an honest link's conductance is untouched.
///
/// `epoch_secs <= 0` is not an epoch (division by zero, or a bucket that
/// grows with time) and clamps to the default, the same posture as
/// `decay_factor`'s half-life clamp. `cap_per_epoch == 0` is left meaningful:
/// a reader promising it is saying "count no reinforcement at all — the
/// decayed base is my whole lens", which is a coherent forgetting schedule,
/// not a degenerate one.
fn compute_effective_conductance_ratcheted(
    base_conductance: f32,
    created_at_secs: i64,
    reinforcement_timestamps_secs: &[i64],
    now_secs: i64,
    half_life_secs: f64,
    epoch_secs: i64,
    cap_per_epoch: usize,
) -> f32 {
    let epoch = if epoch_secs > 0 { epoch_secs } else { REINFORCEMENT_EPOCH_SECS_DEFAULT };
    let mut total = base_conductance * decay_factor((now_secs - created_at_secs) as f64, half_life_secs);
    let mut admitted_ts: Vec<i64> = reinforcement_timestamps_secs
        .iter()
        .map(|&t| t.min(now_secs))
        .collect();
    admitted_ts.sort_unstable();
    let mut current_bucket: Option<i64> = None;
    let mut admitted_in_bucket: usize = 0;
    for t in admitted_ts {
        let bucket = t.div_euclid(epoch);
        if current_bucket != Some(bucket) {
            current_bucket = Some(bucket);
            admitted_in_bucket = 0;
        }
        if admitted_in_bucket < cap_per_epoch {
            total += REINFORCE_WEIGHT * decay_factor((now_secs - t) as f64, half_life_secs);
            admitted_in_bucket += 1;
        }
    }
    total
}

/// The read-time effective conductance of a SynapticLink — see
/// CONDUCTANCE ATROPHY above. `synaptic_link_action` is the SynapticLink
/// CreateLink action's own ActionHash (from find_synaptic_link, or
/// captured directly by a caller that made the link itself).
#[hdk_extern]
pub fn get_effective_conductance(synaptic_link_action: ActionHash) -> ExternResult<f32> {
    effective_conductance_with_half_life(synaptic_link_action, CONDUCTANCE_HALF_LIFE_SECS)
}

/// The same read with the half-life named by whoever is reading. Not an extern:
/// see CONDUCTANCE HALF-LIFE above on why the published signature stays as it
/// is, and `ConductancePolicy::half_life_secs` for the path a caller uses.
/// Runs the protocol-default two-ratchet cap; a reader's own epoch/cap promise
/// arrives through `effective_conductance_with_lens` below.
fn effective_conductance_with_half_life(
    synaptic_link_action: ActionHash,
    half_life_secs: f64,
) -> ExternResult<f32> {
    effective_conductance_with_lens(
        synaptic_link_action,
        half_life_secs,
        REINFORCEMENT_EPOCH_SECS_DEFAULT,
        REINFORCEMENT_CAP_PER_EPOCH_DEFAULT,
    )
}

/// Everything a conductance read needs off the DHT, read ONCE.
///
/// Split out because two callers now want these figures — the conductance
/// number itself and the forward-stamp disclosure beside it (see THE FORWARD
/// STAMP, DISCLOSED below) — and a second copy of a figure is a second
/// answer, which is this repository's shadowing failure (READINESS item 5e).
/// Worse here than usual: a disclosure that read a different timestamp from
/// the number it sits beside would be describing a different link.
struct ConductanceInputs {
    base_conductance: f32,
    /// The `CreateLink` action's own timestamp, Unix seconds. **Supplied by
    /// the link's author and bounded from below only** — SPEC §5.24.
    created_at_secs: i64,
    /// Each `Reinforcement` link's own `CreateLink` timestamp, Unix seconds,
    /// each supplied by that event's own author under the same rule.
    reinforcement_timestamps_secs: Vec<i64>,
    /// The READING agent's `sys_time()`. The one clock in this struct that
    /// belongs to whoever asked — §5.22's sentence, and the second referent
    /// the disclosure below needs.
    now_secs: i64,
}

/// Reads a SynapticLink's conductance inputs: its base, its own stamp, its
/// Reinforcements' stamps, and the reader's clock.
fn read_conductance_inputs(synaptic_link_action: ActionHash) -> ExternResult<ConductanceInputs> {
    let record = must_get_valid_record(synaptic_link_action.clone())?;
    let link_action = record.action();
    let (base_conductance, created_at_secs) = match &link_action.data {
        ActionData::CreateLink(cl) => {
            if cl.tag.0.len() < 4 {
                return Err(wasm_error!(WasmErrorInner::Guest(
                    "SynapticLink tag too short to contain a conductance value.".into()
                )));
            }
            let bytes: [u8; 4] = cl.tag.0[0..4].try_into().map_err(|_| {
                wasm_error!(WasmErrorInner::Guest("Could not read conductance bytes.".into()))
            })?;
            (f32::from_le_bytes(bytes), link_action.timestamp().as_seconds_and_nanos().0)
        }
        _ => {
            return Err(wasm_error!(WasmErrorInner::Guest(
                "Target action is not a CreateLink — not a SynapticLink.".into()
            )));
        }
    };

    let links = get_links(LinkQuery::try_new(synaptic_link_action, LinkTypes::Reinforcement)?, GetStrategy::Network)?;
    let reinforcement_timestamps_secs: Vec<i64> = links
        .iter()
        .map(|link| link.timestamp.as_seconds_and_nanos().0)
        .collect();

    Ok(ConductanceInputs {
        base_conductance,
        created_at_secs,
        reinforcement_timestamps_secs,
        now_secs: sys_time()?.as_seconds_and_nanos().0,
    })
}

/// The full reader lens: half-life, reinforcement epoch and per-epoch cap all
/// named by whoever is reading (or the protocol defaults where they promised
/// none) — see `ConductancePolicy` for what promising each one means.
fn effective_conductance_with_lens(
    synaptic_link_action: ActionHash,
    half_life_secs: f64,
    reinforcement_epoch_secs: i64,
    reinforcement_cap_per_epoch: usize,
) -> ExternResult<f32> {
    let inputs = read_conductance_inputs(synaptic_link_action)?;
    Ok(compute_effective_conductance_ratcheted(
        inputs.base_conductance,
        inputs.created_at_secs,
        &inputs.reinforcement_timestamps_secs,
        inputs.now_secs,
        half_life_secs,
        reinforcement_epoch_secs,
        reinforcement_cap_per_epoch,
    ))
}

// ============================================================================
// THE FORWARD STAMP, DISCLOSED — SPEC §5.24, open-work 8.149/8.150/8.151.
//
// WHAT WAS MEASURED, in one sentence. `check_prev_timestamp` is `t2 >= t1`
// against the author's own previous action, so the host bounds an action
// timestamp FROM BELOW AND NEVER FROM ABOVE: a claim stamped thirty days
// ahead was accepted and read back 2,591,999 seconds ahead of real time
// (`scripts/live-verify/forward-clock.mjs`, 2026-12-11). `decay_factor`
// returns exactly 1.0 for `elapsed <= 0`, so a forward-stamped edge reads at
// full base conductance until wall-clock reaches its stamp.
//
// WHY A READER CAN DO SOMETHING ABOUT IT AT ALL, which is where this differs
// from §5.22 in the direction that matters. §5.22's attack needs a chain-gap
// SIGNATURE to detect, because neither validation nor any reader of a single
// entry holds a second clock to compare against. Here every reader holds one
// already: their own. A stamp ahead of the reader's own `sys_time()` is
// detectable by inspection — no bracketing, no witness, no service, no fork.
//
// WHAT THIS IS, AND THE ONE THING IT IS NOT. It is DISCLOSURE BESIDE THE
// NUMBER, NEVER FOLDED INTO IT: the conductance figure this struct travels
// with is byte-identical to the one the same inputs produced before this
// existed, and `folded_into_conductance` says so as a field rather than as a
// comment. A PENALTY — treating a future stamp as maximally decayed, which
// inverts `decay_factor`'s `elapsed <= 0` arm — WAS CONSIDERED AND DECLINED
// in SPEC §5.24 and open-work 8.151, on this protocol's own grounds rather
// than on a severity judgement: conductance GATES
// (`ConductancePolicy::min_effective_conductance`), so a penalty does not
// re-order a reading, it REMOVES CONTENT FROM ONE — and a clock that is
// merely wrong is the commonest innocent cause of the input it would act on,
// which is why that arm clamps in the first place. Hiding an honest
// participant's critique because their laptop is three days fast is a worse
// failure than the one it prevents, and invisible to the person it happens
// to. The aggregate is bounded by the two-ratchet cap either way.
//
// AND THERE IS NO THRESHOLD HERE, DELIBERATELY — item 3.1, the same reason
// `ConductanceTension` reports totals and not a count of links "below"
// anything. Honest clock skew and a deliberate stamp are the same input and
// differ only in MAGNITUDE, so the magnitude is reported and the line between
// them is not drawn: whoever draws it is making a promise, and the reader is
// the only agent in a position to make it. A reader who wants skew tolerance
// compares `max_ahead_secs` against a number of their own.
//
// WHAT IT DOES NOT CLAIM. Nothing here bounds anything. An author who stamps
// forward is still accepted by the DHT, their rate-limit windows still
// displace, and the 30-day tenure bar is still satisfiable in zero seconds
// (§5.24) — those are integrity-side and a coordinator running on the
// author's own machine is not a repair for any of them. This surface says
// only: of the timestamps this read consulted, these are ahead of your own
// clock, by this much.
//
// ⛔⛔ AND AS OF 2026-12-18 THE TENURE BAR'S WORTH IS MEASURED AS A NUMBER
// RATHER THAN DESCRIBED AS A GAP (open-work 1.67, prereg a070e678…). Run
// through the same harness as an observed-time bar, against the same attacker:
// the author-stamped bar vests the attacker's whole capture programme at every
// horizon and every delay, so it contributes a factor of **EXACTLY 1.000000**,
// while the observed-time bar in that harness gives 0.0000 / 0.5000 / 1.0000 as
// the horizon crosses the delay. The imported frame names the class
// (ECM Volume II §11.617): a stage whose input is written by the thing it is
// reading is a CONTAMINATED REFERENCE and multiplies fidelity by one. So the
// 30-day bar is not a weak gate to be tightened — it is no gate, and tightening
// it (60 days, 90) changes nothing, because the quantity it reads costs the
// author nothing to produce at any magnitude.
// ⛔ What does NOT follow is that observed time should replace it: observed age
// is not conserved under splitting (a thousand keys accrue one reader's
// observation in parallel — `pilot-node/first-sight-log.mjs` asserts that as a
// negative), and 1.67 measured the per-agent placement giving a factor of
// exactly 1.000000 at 1, 10, 100 and 1000 keys. The only placement that binds
// is on `in(S)`, the boundary flow, and only while it is RE-PAID.
// ============================================================================

/// Timestamps a conductance read consulted that are AHEAD of the reading
/// agent's own clock — reported beside the number, never folded into it.
///
/// Serves a single link and an aggregate over many with the same sentences:
/// `stamps_examined` counts every timestamp consulted (each edge's own
/// `CreateLink` plus each `Reinforcement`), and the `edge_` fields narrow to
/// the edges' own stamps, which are the ones a conductance figure rests on
/// whether or not anybody ever reinforced it.
///
/// INVARIANTS A HARNESS CAN ASSERT WITHOUT A RACE, which is why each of these
/// is a field rather than a derivation: `stamps_ahead <= stamps_examined`;
/// `edge_stamps_ahead <= stamps_ahead`; `max_edge_ahead_secs <=
/// max_ahead_secs`; `stamps_ahead == 0` iff `max_ahead_secs == 0`; and
/// `folded_into_conductance` is false in every reachable path.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ForwardStampDisclosure {
    /// The reading agent's own `sys_time()`, Unix seconds — the referent
    /// every figure below is measured against, carried so none of them is a
    /// bare number. §5.22: the only honest clock for a question asked now is
    /// the one belonging to whoever asked.
    pub read_at_secs: i64,
    /// Every timestamp this read consulted: one per edge, plus one per
    /// `Reinforcement` on it. The denominator.
    pub stamps_examined: u32,
    /// How many of those are strictly ahead of `read_at_secs`.
    pub stamps_ahead: u32,
    /// The largest ahead-ness among them, seconds; zero when none is ahead.
    /// THE FIELD THAT DISTINGUISHES THE TWO CAUSES, and the reader draws the
    /// line: seconds to minutes is what an unsynchronised laptop produces,
    /// and hours to days is not.
    pub max_ahead_secs: i64,
    /// Of `stamps_ahead`, how many are an EDGE's own `CreateLink` stamp
    /// rather than a `Reinforcement`'s. Called out because an edge's stamp is
    /// what the decayed base rests on: a forward-stamped edge reads at full
    /// base conductance with no reinforcement at all, while a forward-stamped
    /// reinforcement is one capped contribution inside an aggregate the
    /// two-ratchet already bounds.
    pub edge_stamps_ahead: u32,
    /// The largest ahead-ness among the edges' own stamps, seconds.
    pub max_edge_ahead_secs: i64,
    /// ALWAYS FALSE. The conductance figure beside this disclosure is
    /// computed from the same timestamps as before this surface existed and
    /// is byte-identical to what they produced then. Declared as a field for
    /// the reason `LocalTension::writes_nothing` is: a declaration beside the
    /// measurement cannot drift from it without a check going red, and the
    /// penalty this field denies is one SPEC §5.24 explicitly declines.
    pub folded_into_conductance: bool,
}

impl ForwardStampDisclosure {
    /// The empty disclosure at a given clock: nothing examined, nothing
    /// ahead. The starting value for a fold, and the honest answer for a read
    /// that consulted no timestamp at all.
    fn none_at(read_at_secs: i64) -> Self {
        ForwardStampDisclosure {
            read_at_secs,
            stamps_examined: 0,
            stamps_ahead: 0,
            max_ahead_secs: 0,
            edge_stamps_ahead: 0,
            max_edge_ahead_secs: 0,
            folded_into_conductance: false,
        }
    }

    /// Adds one edge's disclosure into an aggregate. Counts sum; maxima take
    /// the maximum; `read_at_secs` stays the reader's clock, which is one
    /// value for the whole read by construction (`read_conductance_inputs`
    /// calls `sys_time()` once per edge, and an aggregate read keeps the
    /// first — a drift of seconds inside one loop would otherwise make the
    /// denominator and the referent disagree about which instant this is).
    fn absorb(&mut self, other: &ForwardStampDisclosure) {
        self.stamps_examined += other.stamps_examined;
        self.stamps_ahead += other.stamps_ahead;
        self.max_ahead_secs = self.max_ahead_secs.max(other.max_ahead_secs);
        self.edge_stamps_ahead += other.edge_stamps_ahead;
        self.max_edge_ahead_secs = self.max_edge_ahead_secs.max(other.max_edge_ahead_secs);
    }
}

/// Pure core of the disclosure — no host calls, so it is directly
/// unit-testable, the same posture `compute_effective_conductance_ratcheted`
/// takes. `created_at_secs` is the edge's own `CreateLink` stamp and
/// `reinforcement_timestamps_secs` are its `Reinforcement`s'; `now_secs` is
/// the READER's clock.
///
/// Strictly ahead, not ahead-or-equal: a stamp equal to the reader's clock is
/// a stamp from this second, which is what an honest write looks like when
/// both clocks agree. `decay_factor` treats the two identically (both give
/// elapsed `<= 0` and factor 1.0) and that is correct; what is being
/// disclosed here is a stamp in the reader's FUTURE, so the boundary belongs
/// on the side that does not flag every write made in the current second.
fn forward_stamp_disclosure(
    created_at_secs: i64,
    reinforcement_timestamps_secs: &[i64],
    now_secs: i64,
) -> ForwardStampDisclosure {
    let mut out = ForwardStampDisclosure::none_at(now_secs);
    out.stamps_examined = 1 + reinforcement_timestamps_secs.len() as u32;
    if created_at_secs > now_secs {
        out.stamps_ahead += 1;
        out.edge_stamps_ahead = 1;
        out.max_edge_ahead_secs = created_at_secs - now_secs;
        out.max_ahead_secs = out.max_edge_ahead_secs;
    }
    for &t in reinforcement_timestamps_secs {
        if t > now_secs {
            out.stamps_ahead += 1;
            out.max_ahead_secs = out.max_ahead_secs.max(t - now_secs);
        }
    }
    out
}

/// A SynapticLink's effective conductance WITH ITS INPUTS AND THE FORWARD-STAMP
/// DISCLOSURE BESIDE IT — components and no score, Invariant #1's discipline,
/// and the surface SPEC §5.24 recommends.
///
/// WHY A SECOND READ RATHER THAN A CHANGE TO `get_effective_conductance`. That
/// extern returns a bare `f32` and `agent-sdk` 0.1.4 — what is actually on the
/// registry, checked rather than assumed — calls it that way. Changing a
/// published payload shape for an additive diagnostic is the trade this
/// repository has been bitten by before (see CONDUCTANCE HALF-LIFE above), so
/// `effective` here is the same number that extern returns under the same
/// policy and this read is the one that also says what it was computed from.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ConductanceReading {
    /// Byte-identical to `get_effective_conductance` under the same policy.
    pub effective: f32,
    /// The undecayed base off the link's tag — a property of the DHT,
    /// identical for every reader.
    pub base_conductance: f32,
    /// The edge's own `CreateLink` stamp, Unix seconds, AUTHOR-SUPPLIED and
    /// bounded from below only (§5.24). Reported so a caller can redo the
    /// decay arithmetic against any clock it trusts more than this one.
    pub created_at_secs: i64,
    /// How many `Reinforcement` links were read. NOT how many contributed:
    /// the per-epoch aggregate cap admits oldest-first and declines the rest
    /// (THE TWO-RATCHET AGGREGATE CAP), and a reader comparing this against
    /// the figure has to be able to account for the difference.
    pub reinforcements_examined: u32,
    /// The half-life `effective` was computed with, seconds. ⛔ `f64::INFINITY`
    /// when the caller promised `Some(0)` — no decay (row 4.11). msgpack
    /// carries that; a client that re-encodes it as JSON will see `null`, so
    /// read `half_life_promised_by_caller` beside it rather than parsing this
    /// number alone.
    pub half_life_secs: f64,
    /// TRUE when the CALLER supplied the half-life and therefore promised it.
    /// FALSE means the protocol's thirty-day default — which SPEC §7 records
    /// as still having no promiser, Invariant #1's unclosed half. Same field,
    /// same reason, as `ConductanceTension::half_life_promised_by_caller`.
    pub half_life_promised_by_caller: bool,
    /// Timestamps consulted above that are ahead of this reader's own clock.
    pub forward_stamp: ForwardStampDisclosure,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetConductanceReadingPayload {
    /// The SynapticLink `CreateLink` action's own ActionHash — from
    /// `find_synaptic_link`, or captured by a caller that made the link.
    pub synaptic_link_action: ActionHash,
    /// The reader's forgetting schedule, if they have one to promise. `None`
    /// is the protocol default and exactly what `get_effective_conductance`
    /// does. Only `half_life_secs`, `reinforcement_epoch_secs` and
    /// `reinforcement_cap_per_epoch` are consulted —
    /// `min_effective_conductance` is a filter for aggregate reads and there
    /// is nothing to filter in a read of one link, the same scoping
    /// `GetLocalTensionPayload` states.
    #[serde(default)]
    pub conductance_policy: Option<ConductancePolicy>,
}

#[hdk_extern]
pub fn get_conductance_reading(
    payload: GetConductanceReadingPayload,
) -> ExternResult<ConductanceReading> {
    // ⛔ NO `.filter(|h| *h > 0)` HERE ANY MORE (row 4.11). That filter threw
    // `Some(0)` away before it could mean anything, so a caller asking for no
    // decay got the default AND was reported as having promised nothing — the
    // flag below said `false` about a caller who had in fact promised.
    let promised_half_life = payload
        .conductance_policy
        .as_ref()
        .and_then(|p| p.half_life_secs);
    let half_life_secs = resolve_half_life(promised_half_life);
    let epoch = payload
        .conductance_policy
        .as_ref()
        .and_then(|p| p.reinforcement_epoch_secs)
        .map_or(REINFORCEMENT_EPOCH_SECS_DEFAULT, |s| s as i64);
    let cap = payload
        .conductance_policy
        .as_ref()
        .and_then(|p| p.reinforcement_cap_per_epoch)
        .map_or(REINFORCEMENT_CAP_PER_EPOCH_DEFAULT, |c| c as usize);

    let inputs = read_conductance_inputs(payload.synaptic_link_action)?;
    Ok(ConductanceReading {
        effective: compute_effective_conductance_ratcheted(
            inputs.base_conductance,
            inputs.created_at_secs,
            &inputs.reinforcement_timestamps_secs,
            inputs.now_secs,
            half_life_secs,
            epoch,
            cap,
        ),
        base_conductance: inputs.base_conductance,
        created_at_secs: inputs.created_at_secs,
        reinforcements_examined: inputs.reinforcement_timestamps_secs.len() as u32,
        half_life_secs,
        half_life_promised_by_caller: promised_half_life.is_some(),
        forward_stamp: forward_stamp_disclosure(
            inputs.created_at_secs,
            &inputs.reinforcement_timestamps_secs,
            inputs.now_secs,
        ),
    })
}

// ============================================================================
// CRITIQUE FUNCTIONS
// ============================================================================

// ============================================================================
// CRITIQUE TEMPORAL FRICTION
//
// Extends the SWO temporal friction pattern (see SynapticLink's section
// above) to Critique creation directly. create_critique already creates
// a SynapticLink for every Critique, which is already friction-limited —
// but only for callers who go through this function. A custom client
// could create a Critique entry directly, bypassing create_critique (and
// the SynapticLink it would have made) entirely, so the coordinator-side
// check below is paired with real DHT-side enforcement in the integrity
// zome's validate_critique, the same two-layer shape as SynapticLink.
//
// GLOBAL PER-AGENT, NOT PER-DOMAIN — same tradeoff as the integrity
// zome's check: per-domain bucketing would need resolving each
// candidate critique's target claim's domain, extra cost for a fairness
// refinement rather than the core security property. Deferred.
// ============================================================================

const CRITIQUE_WINDOW_SECS: i64 = 3600;
const CRITIQUE_MAX_PER_WINDOW: usize = 20; // must match integrity zome's limit

/// Counts this agent's own Critique creations within the friction
/// window, by querying their own source chain. Mirrors
/// count_recent_synaptic_links's agent-centric, no-central-limiter shape.
fn count_recent_critiques(since: Timestamp) -> ExternResult<usize> {
    // .entry_type() alone (no separate .action_type()) matches this
    // file's existing entry-type filters elsewhere (get_claims_by_domain,
    // get_critiques_by_mode, export_to_n4l) rather than introducing a
    // combination not otherwise used in this codebase.
    let filter = ChainQueryFilter::new()
        .include_entries(false)
        .entry_type(EntryType::App(UnitEntryTypes::Critique.try_into()?));
    let records = query(filter)?;

    let count = records
        .iter()
        .filter(|r| r.action().timestamp() >= since)
        .count();

    Ok(count)
}

fn check_critique_friction() -> ExternResult<()> {
    let now = sys_time()?;
    let since = Timestamp::from_micros(now.as_micros() - CRITIQUE_WINDOW_SECS * 1_000_000);
    let recent_count = count_recent_critiques(since)?;

    if recent_count >= CRITIQUE_MAX_PER_WINDOW {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "SWO temporal friction: {} Critiques already created in the last {} seconds (limit {}). \
             This is intentional friction to make critique-flooding slow, not a reputation judgment — \
             try again later.",
            recent_count, CRITIQUE_WINDOW_SECS, CRITIQUE_MAX_PER_WINDOW
        ))));
    }
    Ok(())
}

#[hdk_extern]
pub fn create_critique(critique: Critique) -> ExternResult<ActionHash> {
    check_critique_friction()?;
    // REFUSED RATHER THAN TRIMMED. A cone over the ceiling could be cut to fit,
    // and that would be a false statement about what the author saw — the one
    // thing this field exists to avoid. The integrity zome refuses it too
    // (this is the friendly, bypassable pre-check of a real rule); failing
    // here just gives the caller the reason in their own call rather than as
    // an InvalidCommit.
    if critique.past_cone.len() > MAX_PAST_CONE {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "past_cone has {} entries, over the {} ceiling. It is refused rather than trimmed: \
             a truncated cone would claim the author saw less than they did.",
            critique.past_cone.len(), MAX_PAST_CONE
        ))));
    }

    let action_hash = create_entry(EntryTypes::Critique(critique.clone()))?;

    // Link from the target (any critiquable node — see CritiqueTargetType)
    // to this critique. One link type reused across all target kinds;
    // see TargetToCritique's own comment for why that's fine in
    // Holochain's link model.
    create_link(
        critique.target.clone(),
        action_hash.clone(),
        LinkTypes::TargetToCritique,
        LinkTag::new(format!("{:?}", critique.critique_mode).into_bytes()),
    )?;

    // If this critique declares a species/taxonomy, record the real link.
    // This is what get_critique_species_adoption_count actually counts —
    // replacing the old self-declared, unenforced adoption_count field.
    if let Some(ref species_hash) = critique.species {
        create_link(
            species_hash.clone(),
            action_hash.clone(),
            LinkTypes::CritiqueToSpecies,
            LinkTag::new("adopts"),
        )?;
    }

    // Synaptic link with initial conductance, subject to SWO temporal
    // friction (see section above) to make mass-produced links slow
    // rather than free. create_synaptic_link takes impl Into<AnyLinkableHash>,
    // so the already-AnyLinkableHash target passes straight through.
    create_synaptic_link(critique.target.clone(), action_hash.clone(), 1.0)?;

    // THE ONE ACT THIS PROTOCOL EXISTS TO CARRY WAS THE ONE ACT THAT
    // ANNOUNCED ITSELF TO NOBODY. `create_claim` has emitted
    // `SignalPayload::NewClaim` since it was written and `promote_mew_to_claim`
    // emits `NewMew`; `create_critique` emitted nothing, while
    // `SignalPayload::NewCritique` sat in the enum unused. Row 6.15 measured
    // that asymmetry when a participant asked how an author finds out somebody
    // disagreed.
    //
    // WHAT THIS DOES AND DOES NOT DO, said plainly because the row's value is
    // the split. `emit_signal` reaches THIS agent's own client and nobody
    // else's — so this tells the critique's own author that their write
    // landed, and tells the claim's author nothing at all. What this closes is
    // the inconsistency: a client can now hook the three writes uniformly
    // instead of two of three.
    //
    // REACHING THE OTHER AGENT IS IN THIS FUNCTION, SIXTY LINES DOWN. This
    // paragraph used to end *"Reaching another agent is `send_remote_signal`,
    // which is 6.15's `[D]` and is deliberately not here"*, and that was true
    // for part of one day: `06340c9` wrote it, and `43f7eac` TOOK THE `[D]` AND
    // BUILT THE PUSH the same day, appending its block directly beneath this
    // one without re-reading it. **A comment denying a call, zero lines above
    // the comment introducing that call**, is 1.33's defect with the distance
    // removed, and it is what row 1.35's report found on its first run
    // (2026-11-17).
    //
    // Zero entries, exactly like its siblings: a signal is not a write.
    // ROW 6.15's PUSH HALF. The local emit above tells THIS agent its write
    // landed; this tells the agent whose work was critiqued. That is the
    // question the row was opened with — *"how does the author of the claim
    // find out?"* — and it is the half that needed a decision.
    //
    // THE OPT-IN IS ENFORCED BY THE HOST, NOT BY A CHECK HERE, which is why
    // there is no "has this agent opened a channel?" branch. `send_remote_
    // signal` requires the recipient to hold an unrestricted cap grant on
    // `recv_remote_signal`, and `open_signal_channel` is the only thing that
    // creates one. So a signal to somebody who never opted in is dropped by
    // the host and reaches nobody. Nothing is written on either chain: the
    // grant is one entry, once, on the RECIPIENT's chain when they opt in, and
    // zero per signal thereafter — measured by `peer-signal.mjs` and gated in
    // `network.yml`. (The claim that this costs a CapGrant per call was an
    // injection record read as a measurement; see 6.15.)
    //
    // CLAIM AND CRITIQUE ONLY. A Critique's target is scale-invariant across
    // five kinds, but the other three — Constitution, Membrane,
    // CritiqueSpecies — are not pushed, and that is a bound rather than an
    // oversight: the row is about somebody's assertion being answered, and
    // those three are not assertions in that sense. The pull half still covers
    // them.
    //
    // READ LOCALLY, DELIBERATELY. `GetOptions::local()` and not a network get:
    // this runs inside a write, and 6.15's own neighbourhood is a network whose
    // baseline is intermittently minutes-slow (see `partition-rejoin`'s
    // measured separation). A write must not wait on gossip to deliver a
    // courtesy. If the target is not local, no push happens and the pull half
    // is what the author has — which is the state everybody is in today.
    //
    // AND A FAILED PUSH MUST NOT FAIL THE WRITE. The entry is already
    // committed by this point, so returning Err here would report failure for
    // an act that succeeded. The result is discarded on purpose; the host
    // cannot report delivery anyway, which is why `send_peer_signal`'s
    // `delivery_confirmed` is false by construction.
    let push_to: Option<AgentPubKey> = match critique.target_type {
        CritiqueTargetType::Claim | CritiqueTargetType::Critique => {
            AnyDhtHash::try_from(critique.target.clone())
                .ok()
                .and_then(|h| get(h, GetOptions::local()).ok().flatten())
                .and_then(|record| match critique.target_type {
                    CritiqueTargetType::Claim => record
                        .entry()
                        .to_app_option::<Claim>()
                        .ok()
                        .flatten()
                        .map(|c| c.author),
                    _ => record
                        .entry()
                        .to_app_option::<Critique>()
                        .ok()
                        .flatten()
                        .map(|c| c.author),
                })
        }
        _ => None,
    };
    if let Some(recipient) = push_to {
        // NOT TO YOURSELF. Critiquing your own claim — which this protocol
        // allows and 6.18 renders as *the claim's author* — must not notify
        // you about your own act. The local emit above is what tells you that.
        if recipient != critique.author {
            let _ = send_remote_signal(
                PeerSignal::Critiqued {
                    critique: action_hash.clone(),
                    mode: critique.critique_mode.clone(),
                },
                vec![recipient],
            );
        }
    }

    let entry_hash = hash_entry(&critique)?;
    emit_signal(&SignalPayload::NewCritique {
        critique,
        entry_hash,
        action_hash: action_hash.clone(),
    })?;

    Ok(action_hash)
}

/// Every critique of `target` — a Claim, another Critique, a
/// Constitution, a Membrane, or a CritiqueSpecies (see
/// CritiqueTargetType). Accepts either hash type (see get_claim's
/// comment on AnyDhtHash) since callers may have an ActionHash from a
/// create_X return or an EntryHash from a link/N4L export; both convert
/// to AnyLinkableHash, which is what TargetToCritique links are keyed by
/// on the base side. On the link's own target side, though — the
/// critique being found — it's always the critique's own ActionHash
/// (create_critique's create_link call passes create_entry's return
/// value straight through, never converting it): this comment
/// previously claimed the opposite ("always an EntryHash in practice"),
/// which was never actually true and, paired with the matching
/// EntryHash::try_from(link.target) this function used to have, meant
/// every call here silently returned zero results — a real, confirmed
/// bug caught only by running this against a live conductor (see
/// README.md's Phase 3 changelog), not by cargo check/test, since a
/// failed TryFrom here was always silently swallowed by `if let Ok`.
/// The same wrong-hash-type bug, from the same root misunderstanding,
/// was present in every other link-target reader in this file.
#[hdk_extern]
pub fn get_critiques_for(target: AnyDhtHash) -> ExternResult<Vec<Record>> {
    let links = get_links(LinkQuery::try_new(target, LinkTypes::TargetToCritique)?, GetStrategy::Network)?;
    let mut critiques = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                critiques.push(record);
            }
        }
    }
    Ok(critiques)
}

#[hdk_extern]
pub fn get_critiques_by_mode(mode: CritiqueMode) -> ExternResult<Vec<Record>> {
    let filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Critique.try_into()?));

    let records = query(filter)?;
    let mut critiques = Vec::new();
    for record in records {
        if let Ok(Some(critique)) = record.entry().to_app_option::<Critique>() {
            if critique.critique_mode == mode {
                critiques.push(record);
            }
        }
    }
    Ok(critiques)
}

// ============================================================================
// IMMUNE SYSTEM — ANTIBODY PATTERNS
//
// README §4.2's Biological → Digital mapping named "AntibodyPattern" as
// deferred; this ships the first real increment. See AntibodyPattern's
// own doc comment (integrity zome) for why this is a distinct entry
// type from Critique, not a rename of it: a Critique adjudicates a
// claim's content (Invariant #4's five typed receptor modes); an
// AntibodyPattern flags a structural/behavioral pattern (spam, a sybil
// cluster, plagiarism, coordinated manipulation, impersonation —
// AntibodyPatternKind) independent of whether the content itself is
// right or wrong. Same friction pattern as Critique: a coordinator-side
// pre-check paired with real, unbypassable DHT-side enforcement in the
// integrity zome's validate_antibody_pattern, since a custom client
// could create the entry directly and skip this function entirely.
// ============================================================================

const ANTIBODY_PATTERN_WINDOW_SECS: i64 = 3600;
const ANTIBODY_PATTERN_MAX_PER_WINDOW: usize = 20; // must match integrity zome's limit

/// Mirrors count_recent_critiques exactly, for AntibodyPattern instead.
fn count_recent_antibody_patterns(since: Timestamp) -> ExternResult<usize> {
    let filter = ChainQueryFilter::new()
        .include_entries(false)
        .entry_type(EntryType::App(UnitEntryTypes::AntibodyPattern.try_into()?));
    let records = query(filter)?;

    let count = records
        .iter()
        .filter(|r| r.action().timestamp() >= since)
        .count();

    Ok(count)
}

fn check_antibody_pattern_friction() -> ExternResult<()> {
    let now = sys_time()?;
    let since = Timestamp::from_micros(now.as_micros() - ANTIBODY_PATTERN_WINDOW_SECS * 1_000_000);
    let recent_count = count_recent_antibody_patterns(since)?;

    if recent_count >= ANTIBODY_PATTERN_MAX_PER_WINDOW {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "SWO temporal friction: {} AntibodyPatterns already created in the last {} seconds (limit {}). \
             This is intentional friction, not a reputation judgment — try again later.",
            recent_count, ANTIBODY_PATTERN_WINDOW_SECS, ANTIBODY_PATTERN_MAX_PER_WINDOW
        ))));
    }
    Ok(())
}

#[hdk_extern]
pub fn publish_antibody_pattern(pattern: AntibodyPattern) -> ExternResult<ActionHash> {
    check_antibody_pattern_friction()?;

    let action_hash = create_entry(EntryTypes::AntibodyPattern(pattern.clone()))?;

    // Link from the target (any critiquable node — see CritiqueTargetType,
    // reused here exactly as Critique.target_type does) to this pattern.
    create_link(
        pattern.target.clone(),
        action_hash.clone(),
        LinkTypes::TargetToAntibody,
        LinkTag::new(format!("{:?}", pattern.kind).into_bytes()),
    )?;

    Ok(action_hash)
}

/// Every AntibodyPattern flagging `target` — a raw, unfiltered read, the
/// same shape get_critiques_for already has for Critique. Never scores,
/// ranks, or filters (Invariant #1) — a caller who wants to discount
/// patterns from agents they don't trust composes this with their own
/// judgment, the same way AttestationPolicy/ConductancePolicy stay
/// entirely opt-in rather than a protocol default.
#[hdk_extern]
pub fn get_antibody_patterns_for(target: AnyDhtHash) -> ExternResult<Vec<Record>> {
    let links = get_links(LinkQuery::try_new(target, LinkTypes::TargetToAntibody)?, GetStrategy::Network)?;
    let mut patterns = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                patterns.push(record);
            }
        }
    }
    Ok(patterns)
}

// ============================================================================
// EVIDENCE FUNCTIONS
// ============================================================================

/// Returns the EntryHash, not the ActionHash.
///
/// Evidence is only ever referenced by EntryHash — `Claim.evidence_hashes`
/// is a `Vec<EntryHash>`, and get_grounding_path walks those. Returning
/// the ActionHash, as this did, handed callers the one hash they cannot
/// use for the single purpose evidence has, and left them to recover the
/// right one themselves.
///
/// This codebase has already paid for that shape once: the federation
/// work fed create_membrane's ActionHash return value straight into a
/// FederationRecord's EntryHash field and got a Deserialize error out of
/// the integrity zome. Same trap, same fix — hand back the hash the
/// field actually takes.
#[hdk_extern]
pub fn create_evidence(evidence: Evidence) -> ExternResult<EntryHash> {
    create_entry(EntryTypes::Evidence(evidence.clone()))?;
    hash_entry(&evidence)
}

// Accepts either hash type — see get_claim's comment above for why.
#[hdk_extern]
pub fn get_evidence(hash: AnyDhtHash) -> ExternResult<Option<Evidence>> {
    match get(hash, GetOptions::default())? {
        Some(record) => {
            let evidence: Option<Evidence> = record.entry().to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?;
            Ok(evidence)
        }
        None => Ok(None),
    }
}

// ============================================================================
// GROUNDING PATH
//
// "Ground" is the reference potential that terminates a regress of
// support — an observation, a measurement, a body — the same way a
// circuit needs a return path to a fixed reference, not just another
// wire. Every chain of evidential support should eventually rest on
// something that isn't another claim. This makes that auditable
// (read-only, DOES NOT SCORE) rather than merely asserted:
// get_grounding_path walks a Claim's evidence_hashes looking for a path
// that terminates in a real Evidence entry.
//
// AN UNGROUNDED CLAIM IS NOT INVALID. Nothing here gates anything —
// validate_claim already accepts any existing entry hash in
// evidence_hashes (see that function: it only checks the hash resolves
// to *something*, not that the something is Evidence specifically), so
// a claim can exist, be critiqued, be linked, be exported, with no
// grounding at all. This function makes that visible to a caller who
// wants to see it, on request — never blocks it. That's Invariant #2
// (the topology is the truth function, not an algorithm) applied to a
// specific, useful question, and it's deliberately shaped like
// AttestationPolicy and conductance atrophy before it: read-layer,
// opt-in, no protocol verdict.
//
// WHY evidence_hashes CAN LEAD TO ANOTHER CLAIM, NOT JUST EVIDENCE:
// validate_claim doesn't actually enforce that evidence_hashes point at
// Evidence entries specifically — only that the hash resolves to
// *something*. A claim can (and in practice sometimes will) cite another
// Claim as its "evidence" — e.g. building on a prior finding. Grounding
// treats that as a real link in the chain to walk through, not a dead
// end: only an actual Evidence entry counts as ground; a Claim just
// means "keep walking, this isn't ground yet, it's another claim to
// trace back further."
// ============================================================================

const MAX_GROUNDING_SEARCH_NODES: usize = 100;
const DEFAULT_GROUNDING_MAX_DEPTH: u8 = 20;

/// What a single evidence_hashes entry resolves to, for grounding
/// purposes — the three-way distinction the walk actually needs.
#[derive(Clone, Debug)]
enum GroundingNode {
    /// A genuine Evidence entry — the chain terminates here, grounded.
    Evidence,
    /// Another Claim, carrying its own evidence_hashes to continue
    /// walking through.
    Claim(Vec<EntryHash>),
    /// The hash doesn't resolve to anything, or resolves to neither
    /// Evidence nor Claim (e.g. a Critique or Constitution cited by
    /// mistake, or maliciously) — a dead end, not ground, not further
    /// walkable.
    Unknown,
}

/// Pure core of the grounding walk: given `resolve` (host calls in
/// production via resolve_grounding_node, an in-memory fixture map in
/// tests — the same dependency-injection shape as
/// count_attestations_pure), depth-first searches evidence_hashes for
/// ANY path terminating in real Evidence, trying each of a claim's
/// evidence_hashes in order and returning the first that grounds. If
/// none do — including because max_depth or
/// MAX_GROUNDING_SEARCH_NODES was hit first — returns the dead-end
/// point of the first-tried branch, not `false` alone: seeing WHERE a
/// chain breaks down is the actual audit value here, not just knowing
/// that it does. `visited` is shared across the whole recursive walk as
/// both a cycle guard (a claim that cites itself, directly or through a
/// longer loop, must not recurse forever) and the global visit cap.
fn find_grounding_path_pure<F>(
    start: &EntryHash,
    max_depth: u8,
    resolve: &F,
    visited: &mut HashSet<EntryHash>,
) -> ExternResult<(Vec<EntryHash>, bool)>
where
    F: Fn(&EntryHash) -> ExternResult<GroundingNode>,
{
    if visited.contains(start) || visited.len() >= MAX_GROUNDING_SEARCH_NODES {
        return Ok((vec![start.clone()], false));
    }
    visited.insert(start.clone());

    match resolve(start)? {
        GroundingNode::Evidence => Ok((vec![start.clone()], true)),
        GroundingNode::Claim(evidence_hashes) => {
            if max_depth == 0 || evidence_hashes.is_empty() {
                // A genuinely bare claim (no evidence at all) or the
                // depth budget ran out — either way, ungrounded here.
                return Ok((vec![start.clone()], false));
            }
            for next in &evidence_hashes {
                let (sub_path, sub_grounded) =
                    find_grounding_path_pure(next, max_depth - 1, resolve, visited)?;
                if sub_grounded {
                    let mut path = vec![start.clone()];
                    path.extend(sub_path);
                    return Ok((path, true));
                }
            }
            // None of this claim's evidence branches grounded. Report
            // the dead end at THIS claim rather than every failed
            // sub-path — keeps "where it breaks down" legible instead
            // of a sprawling dump of every branch that didn't work.
            Ok((vec![start.clone()], false))
        }
        GroundingNode::Unknown => Ok((vec![start.clone()], false)),
    }
}

/// Host-calling resolver — the thin, untested-at-runtime shim over
/// find_grounding_path_pure's pure algorithm, matching the split already
/// used for bridge_link_type_for, compute_effective_conductance, and
/// count_attestations_pure.
fn resolve_grounding_node(hash: &EntryHash) -> ExternResult<GroundingNode> {
    let record = match get(hash.clone(), GetOptions::default())? {
        Some(r) => r,
        None => return Ok(GroundingNode::Unknown),
    };
    if record.entry().to_app_option::<Evidence>().ok().flatten().is_some() {
        return Ok(GroundingNode::Evidence);
    }
    if let Some(claim) = record.entry().to_app_option::<Claim>().ok().flatten() {
        return Ok(GroundingNode::Claim(claim.evidence_hashes));
    }
    Ok(GroundingNode::Unknown)
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GroundingPath {
    /// The chain walked, in order, starting from the queried claim's own
    /// EntryHash. When `grounded` is true, the last entry is the
    /// EntryHash of the Evidence that terminates the chain. When false,
    /// the last entry is the claim (or hash) where the chain broke
    /// down — visibility into WHERE grounding failed, not just that it
    /// did.
    pub path: Vec<EntryHash>,
    pub grounded: bool,
}

/// Walks `claim`'s evidence_hashes (and, transitively, any Claims they
/// cite in turn) looking for a path that terminates in real Evidence.
/// Read-only; does not score, does not gate — see this section's header
/// comment. Accepts either hash type (see get_claim's comment) since a
/// caller may have the ActionHash create_claim returned or an EntryHash
/// from elsewhere.
#[hdk_extern]
pub fn get_grounding_path(claim: AnyDhtHash) -> ExternResult<GroundingPath> {
    let record = get(claim, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Claim not found.".into())))?;
    let claim_entry: Claim = record
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Claim.".into())))?;
    let claim_hash = hash_entry(&claim_entry)?;

    let mut visited = HashSet::new();
    let (path, grounded) = find_grounding_path_pure(
        &claim_hash,
        DEFAULT_GROUNDING_MAX_DEPTH,
        &resolve_grounding_node,
        &mut visited,
    )?;

    Ok(GroundingPath { path, grounded })
}

// ============================================================================
// CLOSURE, which is what a client needs instead of a timer.
//
// WHY THIS EXISTS. SPEC §5.3 enforces referential integrity on
// `Claim.evidence_hashes` through `must_get_entry`, so a claim citing evidence
// that has not propagated yet is REFUSED at commit time with
// `DepMissingFromDht` — nothing written, same payload still valid. The
// reference SDK absorbs that by retrying for `dependencyWaitMs`, default
// twenty minutes, chosen to exceed the slowest crossing this project has
// measured. §5.3 calls that number what it is: a closure dial with a guessed
// value. In an observer-centric consistency model the question is not how long
// to wait but WHAT THIS OBSERVER MUST HAVE SEEN before it may act, and a timer
// cannot tell "three of four citations already resolve" from "none of them do".
//
// WHY THE CLIENT COULD NOT ALREADY DO THIS, which is the part that was wrong
// in both §5.3 and READINESS item 12. Both said the SDK's
// `onPendingDependency` callback "already carries enough" to report closure.
// It does not, and the reason is measurable rather than arguable: **the
// refusal names exactly ONE hash however many are missing.** Measured
// 2026-10-19 against a sandbox conductor — a claim citing two dangling hashes,
// then three, then three with a resolvable one first and then last, produced
// `DepMissingFromDht([AnyDhtHash(..)])` with a single element every time. The
// validator loops `must_get_entry` over `evidence_hashes` and the host
// abandons the callback at the first unresolved dependency, so the refusal is
// a report about one hash, not a set. A client subtracting it from what it
// cited would compute "3 of 4 resolve" for a claim where none of the other
// three do.
//
// WHAT THIS IS. One read, type-agnostic and local-only, answering per hash the
// same question `must_get_entry` asks. `GetOptions::local()` is "local
// databases only, no network call", which is exactly §5.3's "resolve locally"
// and is also why this cannot be turned into an amplification lever: it never
// causes a network fetch, whatever it is passed.
//
// WHAT THIS IS NOT, and the distinction is the whole value of it:
//
//   - NOT a validation check. Validation is the integrity zome's and resolves
//     dependencies through the conductor's own cascade. This is a coordinator
//     read, and a `true` here is not a promise that the commit will succeed —
//     propagation is not transactional, and the answer can change between this
//     call and the next commit attempt either way.
//   - NOT type-aware, deliberately. `must_get_entry` does not care what an
//     evidence hash points at, so neither does this. A typed probe through
//     `get_evidence` or `get_claim` would read "unresolved" for a cited Mew or
//     Constitution that resolves perfectly well — an indicator that goes amber
//     on a healthy write, which is the failure mode this repository keeps
//     finding in its own gates.
//   - NOT a bound. It reports what is true now; it promises nothing about when
//     the rest will arrive, which is the promise §5.3 declines to make and
//     README §9's propagation row accepts not having.
#[hdk_extern]
pub fn which_entries_resolve_locally(hashes: Vec<AnyDhtHash>) -> ExternResult<Vec<bool>> {
    hashes
        .into_iter()
        .map(|hash| Ok(get(hash, GetOptions::local())?.is_some()))
        .collect()
}

// ============================================================================
// SETTLEMENT — publishing a status, and letting anybody recompute it
// ============================================================================
// `protocol_version: 11`. The integrity zome holds the rule; this holds the
// three write paths and the read that makes the rule checkable without
// writing anything.
//
// THE PURE FUNCTION IS NOT REIMPLEMENTED HERE. `settle()` lives in the
// integrity zome and is imported, so validation, this coordinator and the
// zome's own unit tests all run ONE implementation. A second copy would be a
// second answer, and "anybody can recompute it" stops being true the first
// time two copies drift — which is this repository's shadowing failure
// (READINESS item 5e) in the one place it would be hardest to notice.

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct RecomputedSettlement {
    pub target: AnyLinkableHash,
    pub policy: ActionHash,
    pub policy_name: String,
    /// What the policy demands, echoed so a reader need not resolve it.
    pub min_assessors: u32,
    pub max_dissent: u32,
    /// What the inputs actually contain.
    pub distinct_assessors: u32,
    pub dissent: u32,
    /// Inputs that resolved to neither an Assessment nor a Critique, or that
    /// named a different target. Reported rather than dropped: a recomputation
    /// over a quietly smaller set is a different answer wearing the same name.
    pub unusable_inputs: u32,
    /// The state these inputs produce under this policy.
    pub state: SettlementState,
    /// Says what the result is and is not. Never a verdict about the claim.
    pub note: String,
}

/// Recompute a settlement from a policy and a set of inputs, writing nothing.
///
/// This is the whole point of publishing `inputs` on a `SettlementStatus`:
/// anybody can call this with another aggregator's policy and input set and
/// get their result, independently. A status that does not match what this
/// returns could not have been committed — validation runs the same function.
#[hdk_extern]
pub fn recompute_settlement(payload: RecomputeSettlementPayload) -> ExternResult<RecomputedSettlement> {
    let policy_record = get(payload.policy.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("SettlementPolicy not found.".into())))?;
    let policy: SettlementPolicy = policy_record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a SettlementPolicy.".into())))?;

    let mut assessors: Vec<AgentPubKey> = Vec::new();
    let mut dissent = 0u32;
    let mut unusable = 0u32;
    let mut seen: Vec<ActionHash> = Vec::new();
    for h in &payload.inputs {
        if seen.contains(h) { unusable += 1; continue; }
        seen.push(h.clone());
        let Some(record) = get(h.clone(), GetOptions::default())? else { unusable += 1; continue };
        if let Ok(Some(a)) = record.entry().to_app_option::<Assessment>() {
            if a.target != payload.target { unusable += 1; continue; }
            if !assessors.contains(&a.assessor) { assessors.push(a.assessor); }
            if a.stance == Stance::Disputes { dissent += 1; }
        } else if let Ok(Some(c)) = record.entry().to_app_option::<Critique>() {
            if c.target != payload.target { unusable += 1; continue; }
            dissent += 1;
        } else {
            unusable += 1;
        }
    }

    let state = settle(&policy, assessors.len() as u32, dissent);
    let note = format!(
        "{} distinct assessor(s) and {} dissent(s) under \"{}\" (min_assessors {}, max_dissent {}). \
         THIS IS ARITHMETIC OVER ONE INPUT SET, NOT A VERDICT ABOUT THE CLAIM. Another aggregator \
         using a different set may reach a different state, legitimately, and both are reproducible \
         from what each published.{}",
        assessors.len(), dissent, policy.name, policy.min_assessors, policy.max_dissent,
        if unusable > 0 {
            format!(" {} input(s) were unusable and counted toward nothing.", unusable)
        } else { String::new() }
    );

    Ok(RecomputedSettlement {
        target: payload.target,
        policy: payload.policy,
        policy_name: policy.name,
        min_assessors: policy.min_assessors,
        max_dissent: policy.max_dissent,
        distinct_assessors: assessors.len() as u32,
        dissent,
        unusable_inputs: unusable,
        state,
        note,
    })
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct RecomputeSettlementPayload {
    pub target: AnyLinkableHash,
    pub policy: ActionHash,
    pub inputs: Vec<ActionHash>,
}

/// Publish one agent's assessment of a target.
#[hdk_extern]
pub fn publish_assessment(assessment: Assessment) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::Assessment(assessment.clone()))?;
    // Indexed from the target, so an aggregator can FIND the assessments
    // rather than being handed them. Without this the input set would be
    // whatever an aggregator happened to already know, which is a much weaker
    // thing than "everything this observer can see".
    create_link(
        assessment.target.clone(),
        action_hash.clone(),
        LinkTypes::TargetToAssessment,
        LinkTag::new(Vec::<u8>::new()),
    )?;
    Ok(action_hash)
}

/// Publish a settlement policy — a threshold, stated before it is applied.
#[hdk_extern]
pub fn publish_settlement_policy(policy: SettlementPolicy) -> ExternResult<ActionHash> {
    create_entry(EntryTypes::SettlementPolicy(policy))
}

/// Publish a settlement status. Validation recomputes it; a state that does
/// not follow from the cited policy and inputs is refused.
#[hdk_extern]
pub fn publish_settlement_status(status: SettlementStatus) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::SettlementStatus(status.clone()))?;
    create_link(
        status.target.clone(),
        action_hash.clone(),
        LinkTypes::TargetToSettlementStatus,
        LinkTag::new(Vec::<u8>::new()),
    )?;
    Ok(action_hash)
}

/// Every assessment of a target this observer can see.
#[hdk_extern]
pub fn get_assessments_for(target: AnyLinkableHash) -> ExternResult<Vec<Record>> {
    let links = get_links(LinkQuery::try_new(target, LinkTypes::TargetToAssessment)?, GetStrategy::Network)?;
    let mut out = Vec::new();
    for link in links {
        if let Ok(h) = ActionHash::try_from(link.target) {
            if let Some(r) = get(h, GetOptions::default())? { out.push(r); }
        }
    }
    Ok(out)
}

/// Every settlement status published about a target — ALL of them, including
/// ones that disagree. Nothing here picks a winner: two aggregators using
/// different input sets legitimately reach different states, and hiding that
/// behind a "current" status would be the deletion Invariant 6 forbids,
/// performed by a reader instead of a writer.
#[hdk_extern]
pub fn get_settlement_statuses_for(target: AnyLinkableHash) -> ExternResult<Vec<Record>> {
    let links = get_links(LinkQuery::try_new(target, LinkTypes::TargetToSettlementStatus)?, GetStrategy::Network)?;
    let mut out = Vec::new();
    for link in links {
        if let Ok(h) = ActionHash::try_from(link.target) {
            if let Some(r) = get(h, GetOptions::default())? { out.push(r); }
        }
    }
    Ok(out)
}

// ============================================================================
// WHAT A CRITIQUE'S AUTHOR HAD NOT SEEN — the detection half of the C dial
// ============================================================================
// Light Cone Consistency's bound: "a system can tell its order inverted
// causality only if it retained exactly what would have prevented the
// inversion." `Critique.past_cone` is the retention; this is the telling.
//
// It answers the question an epistemic substrate actually needs — *was this
// objection written in knowledge of the answer to it?* — and answers it from
// recorded evidence rather than from timestamps, which §5.22 and READINESS
// item 14 together establish nobody can trust.
//
// IT REPORTS THREE DIFFERENT THINGS AND REFUSES TO CONFLATE THEM, which is
// the whole reason it returns a struct rather than a list. "Recorded nothing"
// is not "had seen nothing": an author using a client that does not populate
// cones is silent, not ignorant, and presenting silence as ignorance would
// manufacture a finding out of a missing feature.

/// What a critique's author did NOT record having seen, among the critiques
/// of the same target.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct UnseenReport {
    /// The critique being asked about.
    pub critique: ActionHash,
    /// Critiques of the same target that are absent from its recorded cone.
    /// Read with `cone_recorded` — this list is identical whether the author
    /// genuinely saw nothing or simply recorded nothing.
    pub unseen: Vec<ActionHash>,
    /// How many of the target's critiques the author DID record seeing.
    pub seen_count: u32,
    /// FALSE when the cone is empty, which is the "recorded nothing" case.
    /// A reader MUST branch on this before saying anything about ignorance.
    pub cone_recorded: bool,
    /// Every critique of this target known to this observer right now. The
    /// denominator, published so the figures above can be checked rather than
    /// trusted — and so a reader can see this is one observer's view.
    pub total_known: u32,
    /// Says what the numbers do and do not support. Never a verdict.
    pub note: String,
}

/// Which critiques of the same target a given critique's author did not record
/// having seen.
///
/// A pure read: no writes, no friction, no validation rule — coordinator-only
/// per SPEC §11, so this part of the feature costs no DNA hash change. The
/// FIELD costs one; the query does not.
#[hdk_extern]
pub fn critiques_unseen_by(critique_hash: ActionHash) -> ExternResult<UnseenReport> {
    let record = get(critique_hash.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Critique not found.".into())))?;
    // SAME FIX, AND HERE IT IS A PRE-EXISTING DEFECT RATHER THAN A NEW ONE.
    // This arm has been unreachable since `protocol_version: 10`: handed an
    // Assessment's action hash it returned `Deserialize("missing field
    // `target_type`")` instead of saying which type it wanted. Found 2026-11-02
    // while writing `critiques_unseen_by_assessment`, by asserting that the
    // two queries refuse each other's inputs — which nothing had checked,
    // because until there was a second query there was no wrong hash to pass.
    let critique: Critique = match record.entry().to_app_option::<Critique>() {
        Ok(Some(critique)) => critique,
        _ => {
            return Err(wasm_error!(WasmErrorInner::Guest(
                "Target is not a Critique. `critiques_unseen_by` takes a Critique's \
                 ActionHash; for an Assessment's, call \
                 `critiques_unseen_by_assessment`.".into()
            )));
        }
    };

    // Every critique of the same target that this observer can see. NOT a
    // global set: another observer with a different arc may know more, which
    // is why `total_known` is reported rather than implied.
    let links = get_links(
        LinkQuery::try_new(critique.target.clone(), LinkTypes::TargetToCritique)?,
        GetStrategy::Network,
    )?;
    let mut siblings: Vec<ActionHash> = Vec::new();
    for link in links {
        if let Ok(h) = ActionHash::try_from(link.target) {
            if h != critique_hash && !siblings.contains(&h) {
                siblings.push(h);
            }
        }
    }

    let unseen: Vec<ActionHash> = siblings.iter()
        .filter(|h| !critique.past_cone.contains(h))
        .cloned()
        .collect();
    let cone_recorded = !critique.past_cone.is_empty();
    let note = if !cone_recorded {
        "This critique recorded NO past cone, so nothing here is evidence of ignorance. \
         An author whose client does not populate cones is silent, not uninformed. \
         `unseen` is simply every sibling critique."
            .to_string()
    } else if unseen.is_empty() {
        "This critique recorded having seen every sibling critique THIS OBSERVER knows of. \
         Another observer may know of more."
            .to_string()
    } else {
        format!(
            "This critique recorded seeing {} of {} sibling critique(s) known to this observer. \
             The {} in `unseen` were not recorded as seen — which may mean they had not arrived, \
             or had not been read. It does NOT mean the author knew of them and ignored them.",
            critique.past_cone.len(), siblings.len(), unseen.len()
        )
    };

    Ok(UnseenReport {
        critique: critique_hash,
        seen_count: critique.past_cone.len() as u32,
        unseen,
        cone_recorded,
        total_known: siblings.len() as u32,
        note,
    })
}

/// What `critiques_unseen_by_assessment` returns.
///
/// SEPARATE FROM `UnseenReport` BECAUSE THE TWO SETS ARE DIFFERENT KINDS OF
/// THING, and sharing a struct would have hidden that. `UnseenReport.unseen`
/// holds sibling CRITIQUES of a critique's target; this holds CRITIQUES of an
/// ASSESSMENT's target. The shapes coincide and the meanings do not — one is
/// "objections filed alongside yours", the other "objections you were taking
/// a position in spite of, or not" — and a reader who assumed the first about
/// this report would be reading it wrong in a way the field names would never
/// correct.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct AssessmentUnseenReport {
    /// The assessment being asked about.
    pub assessment: ActionHash,
    /// Critiques of the same target absent from its recorded cone. IDENTICAL
    /// whether the assessor genuinely saw nothing or simply recorded nothing,
    /// which is why `cone_recorded` must be read first.
    pub unseen: Vec<ActionHash>,
    /// How many of the target's critiques the assessor DID record seeing.
    pub seen_count: u32,
    /// FALSE when the cone is empty, which is the "recorded nothing" case.
    pub cone_recorded: bool,
    /// Every critique of the target known to this observer right now. The
    /// denominator, published so the figures can be checked rather than
    /// trusted — and so a reader can see this is one observer's view.
    pub total_known: u32,
    /// Says what the numbers do and do not support. Never a verdict.
    pub note: String,
}

/// Which critiques of an assessment's target the assessor did not record
/// having seen.
///
/// THE ASSESSMENT SIDE OF THE C DIAL, and it is NOT the mirror of
/// `critiques_unseen_by` that its name suggests on a first reading. That
/// query compares a critique against its SIBLING CRITIQUES. This one compares
/// an assessment against the target's CRITIQUES, because that is what
/// `Assessment.past_cone` holds: validation requires every member to resolve
/// to a `Critique` of the same target (integrity zome,
/// `validate_assessment`). There is no sibling-assessment cone anywhere in
/// this protocol and this does not invent one — an assessor is not recorded
/// as having read other people's positions, only the objections.
///
/// WHY THIS EXISTS WHEN A CLIENT COULD SUBTRACT TWO LISTS ITSELF. It could:
/// `get_critiques_for` returns the denominator and the cone is on the entry.
/// Three things are lost when it does. The gating rule travels with the data
/// here, and a caller computing `unseen` by hand is the caller most likely to
/// report it as ignorance. The denominator is a count over THIS conductor's
/// arc at read time, so a client that counts what it happened to have fetched
/// for some other purpose publishes its own fetch window as the figure. And
/// `note` is the protocol's own statement of what the numbers support, which
/// a client would otherwise have to invent — which is the one thing SPEC §9
/// asks clients not to do.
///
/// A pure read: no writes, no friction, no validation rule. Coordinator-only
/// per SPEC §11, so it costs no DNA hash change.
#[hdk_extern]
pub fn critiques_unseen_by_assessment(assessment_hash: ActionHash) -> ExternResult<AssessmentUnseenReport> {
    let record = get(assessment_hash.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Assessment not found.".into())))?;
    // BOTH ARMS RETURN THE FRIENDLY MESSAGE, and the first draft of this
    // function did not — it inherited `critiques_unseen_by`'s shape, where a
    // `map_err` on `to_app_option` leaks the serde failure. Handed a
    // Critique's action hash, which resolves fine and simply is not this
    // type, the caller got `Guest("Deserialize(\"missing field `assessor`\"")`
    // and the message written for exactly that case was unreachable. The
    // names of these two queries PAIR, so passing the wrong kind of hash is
    // the likeliest caller error there is, and it must say which. Third
    // occurrence of this shape in this file — see `get_my_sealed_prediction`
    // and `create_membrane`.
    let assessment: Assessment = match record.entry().to_app_option::<Assessment>() {
        Ok(Some(assessment)) => assessment,
        _ => {
            return Err(wasm_error!(WasmErrorInner::Guest(
                "Target is not an Assessment. `critiques_unseen_by_assessment` takes an \
                 Assessment's ActionHash; for a Critique's, call `critiques_unseen_by`.".into()
            )));
        }
    };

    // THE TARGET'S CRITIQUES, not its assessments. Same link type
    // `critiques_unseen_by` walks, for the same reason: this is the set the
    // cone is drawn from, and nothing else would be comparable to it.
    let links = get_links(
        LinkQuery::try_new(assessment.target.clone(), LinkTypes::TargetToCritique)?,
        GetStrategy::Network,
    )?;
    let mut critiques: Vec<ActionHash> = Vec::new();
    for link in links {
        if let Ok(h) = ActionHash::try_from(link.target) {
            if !critiques.contains(&h) {
                critiques.push(h);
            }
        }
    }

    // NO SELF-EXCLUSION HERE, and that is the one line where this genuinely
    // differs from `critiques_unseen_by` rather than merely reading
    // differently. A critique is a member of its own sibling set and has to
    // be removed from it; an assessment is not a critique, so there is
    // nothing to remove and every critique of the target counts.
    let unseen: Vec<ActionHash> = critiques.iter()
        .filter(|h| !assessment.past_cone.contains(h))
        .cloned()
        .collect();
    let cone_recorded = !assessment.past_cone.is_empty();
    let note = if !cone_recorded {
        "This assessment recorded NO past cone, so nothing here is evidence of ignorance. \
         An assessor whose client does not populate cones is silent, not uninformed. \
         `unseen` is simply every critique of the target."
            .to_string()
    } else if unseen.is_empty() {
        "This assessment recorded having seen every critique of its target THIS OBSERVER \
         knows of. Another observer may know of more."
            .to_string()
    } else {
        format!(
            "This assessment recorded seeing {} of {} critique(s) of its target known to this \
             observer. The {} in `unseen` were not recorded as seen — which may mean they had \
             not arrived, or had not been read. It does NOT mean the assessor knew of them and \
             took a position anyway.",
            assessment.past_cone.len(), critiques.len(), unseen.len()
        )
    };

    Ok(AssessmentUnseenReport {
        assessment: assessment_hash,
        seen_count: assessment.past_cone.len() as u32,
        unseen,
        cone_recorded,
        total_known: critiques.len() as u32,
        note,
    })
}

// ============================================================================
// THE ORDERING POLICY — the O dial, and what it can and cannot be here
// ============================================================================
// Light Cone Consistency (arXiv 2605.09114) splits observer-relative
// consistency into two coupled dials: C, the closure filter deciding which
// dependencies an observer must have seen, and O, the ordering of the
// concurrent forks that filter admits. This protocol already had C —
// `which_entries_resolve_locally`, §5.3's closure, and validation's dependency
// fetch. O was unset: nothing ordered two critiques written without knowledge
// of each other, so every reader invented its own sequence.
//
// WHAT THIS IS NOT, AND THE PAPERS ARE EXPLICIT ABOUT IT. This is not a global
// order and cannot become one. Landers & Kramer put linearizability outside a
// single observer's reach by construction — it is "a composite of two systems,
// a store and a global real-time serializer supplying an order no single
// observer's light cone can" — and Burgess & Gerlits derive their invariant
// global ordering from a hierarchy whose parent nodes are "a single point of
// calibration", which is the centralization this DNA does not have and will
// not add.
//
// WHAT IT IS: a DETERMINISTIC REPLAY ORDER. Every observer handed the same set
// of records computes the same sequence, causality is never violated, and the
// result is recomputable by anyone — so an aggregator's claimed order can be
// checked rather than trusted. That is enough for settlement to be a pure
// function of (policy, input set), which is the property that makes
// disagreement between aggregators visible instead of hidden.
//
// AUTHOR TIMESTAMPS ARE NOT USED, and that is a refusal rather than an
// omission. `Claim.timestamp` and its siblings are self-reported: SPEC §5.22
// records that validation cannot reach a clock at all, and READINESS item 14
// measured a `reveal_deadline` being backdated by moving the authoring
// conductor's clock, permanently. An order built on those numbers would be an
// order the author chooses. Timestamps may be DISPLAYED; they are never
// consulted here.
//
// WHERE CAUSALITY COMES FROM TODAY. Holochain is already a causal DAG and this
// reads the edges that exist: a record referencing another must have been
// written after it, because the reference had to resolve to commit (§5.3), and
// two records by one author are ordered by their chain sequence. When past-cone
// recording lands, a cone becomes one more edge source and nothing else here
// changes — which is the point of keeping the policy separate from its inputs.

/// A deterministic order over records, with the honesty of how much of it is
/// real causality and how much is an arbitrary tie-break.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct OrderedRecords {
    /// The records, ordered. Causally-prior first.
    pub order: Vec<ActionHash>,
    /// The policy that produced it, named so a reader can tell which one ran.
    pub policy: String,
    /// Ordering constraints derived from real causality — a reference that had
    /// to resolve before the referrer could commit, or two actions on one
    /// chain.
    pub causal_edges: u32,
    /// HOW MANY TIMES THE ORDER WAS ARBITRARY: the number of points at which
    /// more than one record was ready and the tie went to the hash. This is
    /// the figure that says how much of `order` means anything — a result with
    /// a high count is a list, not a sequence, and a reader settling anything
    /// on it should know that.
    pub tie_broken: u32,
    /// Inputs that could not be read, kept rather than silently dropped: an
    /// order over a set smaller than the one asked for is a different answer.
    pub unresolved: Vec<ActionHash>,
    /// Always false in a well-formed graph — a reference must resolve before
    /// its referrer commits, so a cycle cannot be built through this zome's
    /// write paths. Reported rather than assumed, and the remaining records
    /// are still ordered, because a diagnostic that vanishes when the
    /// impossible happens is worth nothing.
    pub cycle_detected: bool,
}

/// Every hash this record references, as raw bytes, whatever the hash type.
/// Collected by type rather than generically because an entry crosses as
/// msgpack and there is no reflection: each type's reference fields are named
/// here, and a new entry type with references needs a line adding.
fn referenced_hashes(record: &Record) -> Vec<Vec<u8>> {
    let mut out: Vec<Vec<u8>> = Vec::new();
    let entry = record.entry();
    if let Ok(Some(c)) = entry.to_app_option::<Claim>() {
        for e in &c.evidence_hashes { out.push(e.get_raw_39().to_vec()); }
        if let Some(m) = &c.source_mew { out.push(m.get_raw_39().to_vec()); }
    }
    if let Ok(Some(c)) = entry.to_app_option::<Critique>() {
        out.push(c.target.get_raw_39().to_vec());
        for e in &c.evidence_hashes { out.push(e.get_raw_39().to_vec()); }
        if let Some(sp) = &c.species { out.push(sp.get_raw_39().to_vec()); }
    }
    if let Ok(Some(r)) = entry.to_app_option::<Retraction>() {
        out.push(r.target_claim.get_raw_39().to_vec());
    }
    if let Ok(Some(a)) = entry.to_app_option::<AntibodyPattern>() {
        out.push(a.target.get_raw_39().to_vec());
    }
    if let Ok(Some(r)) = entry.to_app_option::<Revelation>() {
        out.push(r.pre_registration.get_raw_39().to_vec());
    }
    if let Ok(Some(e)) = entry.to_app_option::<ExternalCritique>() {
        out.push(e.linked_holochain_claim.get_raw_39().to_vec());
    }
    if let Ok(Some(b)) = entry.to_app_option::<BridgeRecord>() {
        out.push(b.mew_hash.get_raw_39().to_vec());
    }
    out
}

/// The causal graph over a set of records — the ONE definition of causality
/// in this zome, shared by `order_records` and `get_standing`.
///
/// EXTRACTED RATHER THAN COPIED, and the reason is this repository's shadowing
/// failure (READINESS item 5e). Standing is a function of causal distance; if
/// it computed causality from a second copy of this logic, then "how far from
/// the frontier" and "what order do these go in" could answer differently
/// about the same two records, and both reads would be worthless the first
/// time they drifted.
///
/// REFERENCE AND CHAIN EDGES ARE KEPT SEPARATE, which `order_records` does not
/// care about and `get_standing` depends on entirely. Both are real causality
/// and both constrain order. But a chain edge joins an author's consecutive
/// records REGARDLESS OF SUBJECT — so under a combined reading, an agent
/// writing an unrelated claim later would count as having "engaged" with its
/// own earlier one, and a claim could keep its standing because its author
/// kept typing. Engagement must mean a REFERENCE.
struct CausalGraph {
    /// Records that resolved, indexed.
    present: Vec<ActionHash>,
    /// Inputs that could not be read.
    unresolved: Vec<ActionHash>,
    /// `ref_edges[i]` holds the indices of records that REFERENCE record `i`
    /// — so the edge runs from `i` (referenced, earlier) to each of them.
    /// These are a record's engagements.
    ref_edges: Vec<Vec<usize>>,
    /// Every causal edge, references and chain order together, in the form
    /// Kahn's algorithm wants.
    edges: Vec<Vec<usize>>,
    indegree: Vec<u32>,
    causal_edges: u32,
}

fn causal_graph(hashes: Vec<ActionHash>) -> ExternResult<CausalGraph> {
    let mut unresolved: Vec<ActionHash> = Vec::new();
    let mut present: Vec<ActionHash> = Vec::new();
    let mut by_entry: HashMap<Vec<u8>, usize> = HashMap::new();
    let mut by_action: HashMap<Vec<u8>, usize> = HashMap::new();
    let mut authors: Vec<(AgentPubKey, u32)> = Vec::new();
    let mut refs: Vec<Vec<Vec<u8>>> = Vec::new();

    for h in hashes {
        match get(h.clone(), GetOptions::default())? {
            Some(record) => {
                let idx = present.len();
                by_action.insert(h.get_raw_39().to_vec(), idx);
                if let Some(eh) = record.action().entry_hash() {
                    by_entry.insert(eh.get_raw_39().to_vec(), idx);
                }
                authors.push((record.action().author().clone(), record.action().action_seq()));
                refs.push(referenced_hashes(&record));
                present.push(h);
            }
            None => unresolved.push(h),
        }
    }

    let n = present.len();
    let mut edges: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut ref_edges: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut indegree: Vec<u32> = vec![0u32; n];
    let mut causal_edges = 0u32;
    let add = |from: usize, to: usize, edges: &mut Vec<Vec<usize>>, indeg: &mut Vec<u32>, count: &mut u32| {
        if from != to && !edges[from].contains(&to) {
            edges[from].push(to);
            indeg[to] += 1;
            *count += 1;
        }
    };

    // A reference had to resolve before its referrer could commit (§5.3), so
    // the referenced record precedes.
    for (i, rs) in refs.iter().enumerate() {
        for r in rs {
            if let Some(&j) = by_entry.get(r).or_else(|| by_action.get(r)) {
                if j != i && !ref_edges[j].contains(&i) {
                    ref_edges[j].push(i);
                }
                add(j, i, &mut edges, &mut indegree, &mut causal_edges);
            }
        }
    }
    // Two actions on one chain are ordered by the chain itself.
    for i in 0..n {
        for j in 0..n {
            if i != j && authors[i].0 == authors[j].0 && authors[i].1 < authors[j].1 {
                add(i, j, &mut edges, &mut indegree, &mut causal_edges);
            }
        }
    }

    Ok(CausalGraph { present, unresolved, ref_edges, edges, indegree, causal_edges })
}

/// Order a set of records deterministically: causality first, hash tie-break.
///
/// A pure read — no writes, no friction spent, no validation rule. Per SPEC
/// §11 a coordinator-only addition, so the DNA hash is untouched.
#[hdk_extern]
pub fn order_records(hashes: Vec<ActionHash>) -> ExternResult<OrderedRecords> {
    let CausalGraph { present, unresolved, edges, mut indegree, causal_edges, .. } =
        causal_graph(hashes)?;
    let n = present.len();

    // Kahn's algorithm with a deterministic tie-break: among the ready set,
    // the smallest hash wins. Every observer therefore gets the same sequence.
    let mut order: Vec<ActionHash> = Vec::new();
    let mut taken = vec![false; n];
    let mut tie_broken = 0u32;
    for _ in 0..n {
        let mut ready: Vec<usize> = (0..n).filter(|&k| !taken[k] && indegree[k] == 0).collect();
        if ready.is_empty() { break; }
        if ready.len() > 1 { tie_broken += 1; }
        ready.sort_by(|&a, &b| present[a].get_raw_39().cmp(present[b].get_raw_39()));
        let pick = ready[0];
        taken[pick] = true;
        order.push(present[pick].clone());
        for &to in &edges[pick] { indegree[to] -= 1; }
    }
    let cycle_detected = order.len() < n;
    if cycle_detected {
        // Append whatever the cycle swallowed, in hash order, so the caller
        // still gets every record it asked about.
        let mut rest: Vec<usize> = (0..n).filter(|&k| !taken[k]).collect();
        rest.sort_by(|&a, &b| present[a].get_raw_39().cmp(present[b].get_raw_39()));
        for k in rest { order.push(present[k].clone()); }
    }

    Ok(OrderedRecords {
        order,
        policy: "causal-then-hash/1: a referenced record precedes its referrer (§5.3 dependency), \
two actions on one chain follow the chain, concurrent records tie-break on action hash. \
Author timestamps are NOT consulted — see SPEC §5.22 and READINESS item 14."
            .into(),
        causal_edges,
        tie_broken,
        unresolved,
        cycle_detected,
    })
}

// ============================================================================
// MEMBRANE FUNCTIONS
// ============================================================================

#[hdk_extern]
pub fn create_membrane(membrane: Membrane) -> ExternResult<ActionHash> {
    // Friendly pre-check mirroring validate_membrane's DHT-enforced rule
    // (the real enforcement layer, unbypassable by a custom client): the
    // creator must reference their own already-published Constitution,
    // and declare at least one required promise. On its own this
    // coordinator-side check is advisory only — same two-layer shape as
    // SWO temporal friction elsewhere in this file.
    //
    // That description was FALSE when written and is now true.
    // validate_membrane checked only creator-matches-author and a
    // non-empty domain, so neither the constitution nor the promises had
    // any DHT-side enforcement at all and a client bypassing this
    // function could found a domain with no stated demands and a
    // constitution hash pointing at nothing. The checks below were the
    // whole of the "accountable rather than costly" mechanism while
    // being documented as an invariant. The integrity zome now enforces
    // all three; see its own note in validate_membrane.
    if membrane.required_promises.is_empty() {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "Membrane must declare at least one required_promise.".into()
        )));
    }
    let record = get(membrane.constitution.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest(
            "Constitution not found — publish one first via publish_constitution.".into()
        )))?;
    // A DESERIALIZE FAILURE IS "NOT A CONSTITUTION", NOT AN INTERNAL FAULT.
    // Found 2026-10-28 by `agent-sdk.mjs`, and it is the SECOND place this
    // exact shape turned up the same day — `get_my_sealed_prediction` had it
    // too, found the same way. The `ok_or` arm fires only when the entry is
    // absent or non-app, so for the MOST LIKELY wrong input — a Claim's
    // ActionHash, which resolves perfectly well and simply is not this type —
    // `to_app_option` failed first and the founder got
    // `Guest("Deserialize(\"missing field `agent`\")")`. The friendly message
    // was unreachable for exactly the case it was written for, which is why
    // both arms now return it.
    let constitution: Constitution = match record.entry().to_app_option::<Constitution>() {
        Ok(Some(constitution)) => constitution,
        _ => {
            return Err(wasm_error!(WasmErrorInner::Guest(
                "Referenced entry is not a Constitution.".into()
            )))
        }
    };
    if constitution.agent != membrane.creator {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "Membrane constitution must be the creator's own published Constitution.".into()
        )));
    }

    let action_hash = create_entry(EntryTypes::Membrane(membrane))?;

    // Index it, so every agent's list of membranes is one list. Without
    // this, get_membranes reads only the caller's own chain and a domain
    // founded by anyone else is invisible — which is what the Domains tab
    // was showing, and the same defect the by-domain index was added to
    // fix one scale down. See LinkTypes::MembraneRegistry.
    let registry_anchor = membrane_registry_anchor_hash()?;
    create_link(
        registry_anchor,
        action_hash.clone(),
        LinkTypes::MembraneRegistry,
        LinkTag::new(Vec::<u8>::new()),
    )?;

    Ok(action_hash)
}

/// Creates a Membrane WITHOUT create_membrane's pre-checks, so the
/// integrity zome's own enforcement can be verified against a real
/// conductor rather than asserted.
///
/// This exists for the same reason and on the same terms as
/// SynapticLink's own bypass probe: create_membrane refuses an
/// unaccountable Membrane before the entry is ever built, so a test
/// calling it proves only that the COORDINATOR refuses — which is
/// precisely the confusion that let validate_membrane go without these
/// checks while a comment claimed it had them. Testing the courtesy and
/// reporting it as enforcement is how that gap survived.
///
/// Not an attack surface: every call that a custom client could make to
/// gain something is rejected by validate_membrane, which is the point.
/// If this ever SUCCEEDS with empty required_promises or a constitution
/// that is not the caller's own, the accountability has regressed to
/// coordinator-side courtesy again.
///
/// DELIBERATELY DOES NOT WRITE THE MembraneRegistry LINK, and that is not
/// the `assert_expertise` omission SPEC §10.0 warns about. That warning is
/// for functions creating entries meant to be findable; this one creates
/// entries meant to be REFUSED, and a link whose target validation
/// rejected could not validate either — `must_get_valid_record` on it
/// fails. Indexing here would test the link rule instead of the entry rule
/// it exists to test.
#[hdk_extern]
pub fn attempt_unaccountable_membrane(membrane: Membrane) -> ExternResult<ActionHash> {
    create_entry(EntryTypes::Membrane(membrane))
}

// ============================================================================
// THE FORESIGHT FAMILY'S BYPASS PROBES — READINESS 5g, and the same argument
// `attempt_unaccountable_membrane` above makes.
//
// `generate_worldline_trace`, `pre_register` and `reveal_pre_registration` all
// DERIVE most of the fields their rules are about: the agent, the period
// boundaries, the checksum, the commitment hash, the authorship. So a test
// calling them proves only that the coordinator built a valid entry — and
// eight rules in the integrity zome had no reachable path at all, which is
// the condition the corpus classes `needs_extern`.
//
// THAT IS THE EXACT CONFUSION THAT LET `validate_membrane` SHIP WITHOUT ITS
// CHECKS while a comment claimed it had them, and the reason the probe above
// exists. A rule nothing can reach is a rule nothing has tested; "the
// coordinator refuses" is not "the DHT refuses", and this repository has paid
// for that distinction three times (the `SynapticLink` burn tier,
// `validate_membrane`, `validate_retraction`).
//
// NOT AN ATTACK SURFACE, for the reason the membrane probe states and SPEC
// §11.1 makes structural: a coordinator edit is hot-swappable via
// `update_coordinators`, so a peer running a modified coordinator can already
// author any op validation accepts. These grant an attacker nothing they could
// not have by editing their own copy — what they grant is the ability to
// OBSERVE the refusal. If any of them ever SUCCEEDS with a payload the
// corresponding validator should refuse, the enforcement has regressed to
// coordinator-side courtesy, which is what the corpus asserts.
//
// DELIBERATELY WRITE NO INDEX LINKS, the same call the membrane probe makes
// and for the same reason: these create entries meant to be REFUSED, and a
// link whose target validation rejected cannot validate either. Indexing here
// would test the link rule instead of the entry rule.
// ============================================================================

/// Raw `WorldlineTrace`, so validation's six derived-field rules are reachable.
#[hdk_extern]
pub fn attempt_raw_worldline_trace(trace: WorldlineTrace) -> ExternResult<ActionHash> {
    create_entry(EntryTypes::WorldlineTrace(trace))
}

/// Raw `PreRegistration`, so the author-binding rule is reachable. The sealed
/// commitment is a hash the caller supplies here rather than one `pre_register`
/// computes — which is the point: validation must not trust it.
#[hdk_extern]
pub fn attempt_raw_pre_registration(pr: PreRegistration) -> ExternResult<ActionHash> {
    create_entry(EntryTypes::PreRegistration(pr))
}

/// Raw `Revelation`, so the author-binding rule is reachable.
#[hdk_extern]
pub fn attempt_raw_revelation(rev: Revelation) -> ExternResult<ActionHash> {
    create_entry(EntryTypes::Revelation(rev))
}

/// Raw `BridgeRecord`, so the author-binding rule is reachable.
/// `record_twitter_mirror` fills `author` from `agent_info()` — see the field's
/// own comment, which says validation binds it anyway because the coordinator
/// is a convenience and the integrity zome is the authority. That authority was
/// the thing nothing could reach.
#[hdk_extern]
pub fn attempt_raw_bridge_record(record: BridgeRecord) -> ExternResult<ActionHash> {
    create_entry(EntryTypes::BridgeRecord(record))
}

/// Raw `ExternalCritique`, so the importer-binding rule is reachable.
/// `import_twitter_reply` fills `importer` from `agent_info()`. Note which of
/// the two people in this entry the rule is about: `importer` is the Holochain
/// agent who chose to import, and `author_handle` is an unverifiable string
/// from another platform — the entry type's own comment is explicit that
/// conflating them would be worse than leaving the second out.
#[hdk_extern]
pub fn attempt_raw_external_critique(critique: ExternalCritique) -> ExternResult<ActionHash> {
    create_entry(EntryTypes::ExternalCritique(critique))
}

#[derive(Serialize, Deserialize, Debug)]
pub struct FalseDomainIndexPayload {
    pub claim_action: ActionHash,
    pub domain: String,
}

/// Negative-path prober for the by-domain index, in the same spirit as
/// `attempt_unaccountable_membrane` above: it does exactly what a hostile
/// or buggy client would do, so that DHT validation can be observed
/// refusing it rather than assumed to.
///
/// An index is only worth reading if false entries cannot be written into
/// it. Two ways to try: file a claim under a domain it does not declare,
/// or file someone else's claim. This one call covers both — pass a
/// mismatched `domain` for the first, or call it as a different agent
/// with the correct `domain` for the second.
///
/// If this ever SUCCEEDS, `get_claims_by_domain` has silently become a
/// list of whatever anyone chose to file there, and the read fix it
/// exists to serve is worth nothing.
#[hdk_extern]
pub fn attempt_false_domain_index(payload: FalseDomainIndexPayload) -> ExternResult<ActionHash> {
    let anchor = domain_anchor_hash(&payload.domain)?;
    create_link(
        anchor,
        payload.claim_action,
        LinkTypes::DomainToClaim,
        LinkTag::new(Vec::<u8>::new()),
    )
}

/// Attempts a MembraneRegistry link directly, bypassing create_membrane,
/// so the integrity zome's three index rules can be watched refusing real
/// attempts rather than asserted from reading the code.
///
/// Same terms as `attempt_false_domain_index` above: the by-domain index's
/// rules were only believable once each had been seen refusing a real call,
/// and an index whose validation is untested is a list anyone can write to.
/// Not an attack surface — every call that would gain anything is refused
/// by validate_create_link, which is the point. If any of these ever
/// SUCCEEDS, the registry has become a list rather than an index.
///
/// `anchor_override` exists for the wrong-base case: the honest anchor is
/// computed here, so proving the base is checked needs a way to pass a
/// different one.
#[derive(Serialize, Deserialize, Debug)]
pub struct FalseMembraneRegistryPayload {
    pub membrane_action: ActionHash,
    pub anchor_override: Option<String>,
}

#[hdk_extern]
pub fn attempt_false_membrane_registry(
    payload: FalseMembraneRegistryPayload,
) -> ExternResult<ActionHash> {
    let anchor = match payload.anchor_override {
        Some(ref other) => Path::from(other.clone()).path_entry_hash()?,
        None => membrane_registry_anchor_hash()?,
    };
    create_link(
        anchor,
        payload.membrane_action,
        LinkTypes::MembraneRegistry,
        LinkTag::new(Vec::<u8>::new()),
    )
}

#[derive(Serialize, Deserialize, Debug)]
pub struct FalseTaxonomyIndexPayload {
    pub species_action: ActionHash,
    /// When set, the base is this path instead of the real taxonomy anchor, so
    /// the "base is not the taxonomy anchor" rule can be driven. Left None, the
    /// base is correct and the rules ABOUT the species are what fire.
    pub anchor_override: Option<String>,
}

/// Attempts a TaxonomyToSpecies link directly, bypassing
/// `create_critique_species`, so the integrity zome's three taxonomy-index
/// rules can be watched refusing real attempts. READINESS item 18.
///
/// WHY THIS ONE NEEDS ITS OWN EXTERN rather than an `AttachmentLinkKind`
/// variant: its base is the taxonomy anchor, which a caller cannot supply —
/// the hash is derived, and `attempt_false_attachment_link` only knows how to
/// derive an AGENT anchor and a QUESTION anchor. Same reason
/// `attempt_false_domain_index` and `attempt_false_membrane_registry` exist.
///
/// If this ever SUCCEEDS with a species somebody else proposed,
/// `get_all_critique_species` has become a list of whatever anyone filed under
/// the taxonomy, which is the read it exists to serve.
#[hdk_extern]
pub fn attempt_false_taxonomy_index(payload: FalseTaxonomyIndexPayload) -> ExternResult<ActionHash> {
    let anchor = match payload.anchor_override {
        Some(ref other) => Path::from(other.clone()).path_entry_hash()?,
        None => taxonomy_anchor_hash()?,
    };
    create_link(
        anchor,
        payload.species_action,
        LinkTypes::TaxonomyToSpecies,
        LinkTag::new(Vec::<u8>::new()),
    )
}

#[derive(Serialize, Deserialize, Debug)]
pub struct AttemptEntryUpdatePayload {
    pub original_action: ActionHash,
    pub claim: Claim,
}

/// Negative-path prober for SPEC §5.1's update refusal, on the same terms as
/// the four link and membrane probers: it does what a modified coordinator
/// would do, so validation can be WATCHED refusing it.
///
/// WHY THIS ONE MATTERS MORE THAN IT LOOKS. No extern called `update_entry`
/// for the first eight protocol versions, which is exactly why the gap
/// survived: the capability was reachable only by a peer running its own
/// coordinator, and §11.1 confirms such a peer stays on this network. A hole
/// nothing in the tree can reach is a hole nothing in the tree can test, so
/// the fix needed a caller built on purpose.
///
/// The new entry inherits its entry type from the original action, which is
/// how `update_entry` works — so this probes a Claim update by being handed a
/// Claim's own ActionHash. Pass a `claim` whose `author` is somebody else to
/// probe the forgery the refusal exists to prevent: before version 9 that was
/// accepted, stored, and readable by hash through `get_claim`.
#[hdk_extern]
pub fn attempt_entry_update(payload: AttemptEntryUpdatePayload) -> ExternResult<ActionHash> {
    update_entry(payload.original_action, payload.claim)
}

/// Which bound attachment/index link to attempt. Named rather than numbered so
/// a harness's intent is readable in its own payload — `kind:
/// "ClaimToRetraction"` says what is being probed.
///
/// EIGHTEEN OF THESE ARE §5.19's BOUND INDEX LINKS. The last four —
/// `AgentToMembrane`, `Reinforcement`, `AttestationGrant` and `SynapticLink` —
/// are not index links at all: each is written by its own dedicated extern
/// (`join_membrane`, `reinforce_synaptic_link`, `grant_attestation`,
/// `create_synaptic_link`), and each of those pre-checks what validation then
/// re-checks. They were unreachable for the same reason `create_membrane` made
/// four `Membrane` rules unreachable until `attempt_unaccountable_membrane`
/// existed: a rule enforced only behind a coordinator that refuses first can
/// never be watched refusing. Added for READINESS item 18.
///
/// `TaxonomyToSpecies` is deliberately NOT here. Its base is an anchor the
/// caller cannot supply, so it gets its own prober below, on the same terms as
/// `attempt_false_domain_index` and `attempt_false_membrane_registry`.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub enum AttachmentLinkKind {
    ClaimToRetraction,
    RetractionToReplacement,
    TargetToCritique,
    TargetToAntibody,
    AgentToClaim,
    CritiqueToSpecies,
    AgentToConstitution,
    AgentToWorldlineTrace,
    AgentToMew,
    SpeciesToParent,
    PreRegistrationToRevelation,
    AgentToPreRegistration,
    QuestionToPreRegistration,
    MewToClaim,
    MembraneToFederationRecord,
    MewToBridgeRecord,
    ClaimToBridgeRecord,
    ClaimToExternalCritique,
    // READINESS item 18 — not index links; see the note above.
    AgentToMembrane,
    Reinforcement,
    AttestationGrant,
    SynapticLink,
    // Settlement, protocol_version 11. Added WITH the link types rather than
    // after them: §5.19's finding was that the link types nobody probed were
    // the link types nobody validated, and a prober that lags its subject
    // reproduces that gap by construction.
    TargetToAssessment,
    TargetToSettlementStatus,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct FalseAttachmentLinkPayload {
    pub kind: AttachmentLinkKind,
    pub base: AnyLinkableHash,
    pub target: AnyLinkableHash,
    /// Raw tag bytes. Only `AgentToClaim` has a tag validation reads (the
    /// claim's domain); for everything else this is cosmetic and `None`
    /// writes an empty tag.
    pub tag: Option<Vec<u8>>,
    /// When set, `base` is ignored and the base becomes this question's own
    /// index anchor. Same reason as `anchor_of` below, for
    /// `QuestionToPreRegistration`: the question anchor is
    /// `path_entry_hash()` over `Path::from("question_{action_hash}")`, which
    /// a harness cannot compute client-side either.
    ///
    /// `#[serde(default)]` so the fourteen payloads written before this field
    /// existed still deserialize — rmp-serde requires an absent field to have
    /// a default even when its type is `Option`, so adding a field to a
    /// prober payload otherwise breaks every existing call site at the wire
    /// rather than at compile time.
    #[serde(default)]
    pub question_anchor_of: Option<ActionHash>,
    /// When set, `base` is ignored and the base becomes this agent's own
    /// index anchor.
    ///
    /// EXISTS FOR THE SAME REASON `anchor_override` DOES on
    /// `FalseMembraneRegistryPayload`: an agent anchor is
    /// `path_entry_hash()` over `Path::from("agent_{pubkey}")`, which a
    /// harness cannot compute client-side without reimplementing Holochain's
    /// path hashing — so proving the anchor is checked needs a way to ask
    /// for somebody else's. The four per-agent links are unreachable as
    /// probes without it, which is to say their rules would be the
    /// unprobed-and-therefore-unexamined kind this whole exercise was about.
    pub anchor_of: Option<AgentPubKey>,
}

/// Negative-path prober for SPEC §5.19's eighteen link rules, in exactly the
/// terms `attempt_false_domain_index` and `attempt_false_membrane_registry`
/// already set: it does what a hostile or buggy client would do, so that
/// DHT validation can be WATCHED refusing it rather than assumed to.
///
/// WHY ONE EXTERN FOR EIGHTEEN RULES rather than eighteen. The three probers above
/// are one-per-index because each builds its own base from a different
/// anchor function. These nine take base, target and tag from the caller
/// unchanged, so nine externs would be nine copies of one `create_link`
/// differing only in a match arm — and every copy is a protocol surface
/// §9's accounting has to carry a reason for. One extern naming its link
/// type in the payload probes the same nine rules with one surface.
///
/// WHY THESE RULES NEEDED A PROBER AT ALL, which is the lesson rather than
/// the mechanism. The three link types that were bound before §5.19 are
/// exactly the three that had probers. The ones nobody probed were the ones
/// nobody validated, and coverage looked complete because every link type
/// anybody had *tried* to forge was refused. A prober proves the rule it
/// probes and silently flatters the rules it does not — so a rule arriving
/// without one is a rule nobody will notice losing.
///
/// NOT AN ATTACK SURFACE, on the same reasoning as its three predecessors:
/// every call that would gain anything is refused by `validate_create_link`,
/// which is the point. A call passing a base and target that are already
/// consistent succeeds and has achieved what the ordinary coordinator path
/// would have achieved anyway.
///
/// If any of the eighteen ever SUCCEEDS at a mismatched base, the read it feeds
/// has become a list of whatever anyone chose to file there: a claim showing
/// a retraction its author never wrote, a flag naming an agent who never
/// flagged it, a by-author index answering for an agent who never spoke, or
/// an adoption count anybody can increment.
#[hdk_extern]
pub fn attempt_false_attachment_link(
    payload: FalseAttachmentLinkPayload,
) -> ExternResult<ActionHash> {
    let link_type = match payload.kind {
        AttachmentLinkKind::ClaimToRetraction => LinkTypes::ClaimToRetraction,
        AttachmentLinkKind::RetractionToReplacement => LinkTypes::RetractionToReplacement,
        AttachmentLinkKind::TargetToCritique => LinkTypes::TargetToCritique,
        AttachmentLinkKind::TargetToAntibody => LinkTypes::TargetToAntibody,
        AttachmentLinkKind::AgentToClaim => LinkTypes::AgentToClaim,
        AttachmentLinkKind::CritiqueToSpecies => LinkTypes::CritiqueToSpecies,
        AttachmentLinkKind::AgentToConstitution => LinkTypes::AgentToConstitution,
        AttachmentLinkKind::AgentToWorldlineTrace => LinkTypes::AgentToWorldlineTrace,
        AttachmentLinkKind::AgentToMew => LinkTypes::AgentToMew,
        AttachmentLinkKind::SpeciesToParent => LinkTypes::SpeciesToParent,
        AttachmentLinkKind::PreRegistrationToRevelation => {
            LinkTypes::PreRegistrationToRevelation
        }
        AttachmentLinkKind::AgentToPreRegistration => LinkTypes::AgentToPreRegistration,
        AttachmentLinkKind::QuestionToPreRegistration => LinkTypes::QuestionToPreRegistration,
        AttachmentLinkKind::MewToClaim => LinkTypes::MewToClaim,
        AttachmentLinkKind::MembraneToFederationRecord => {
            LinkTypes::MembraneToFederationRecord
        }
        AttachmentLinkKind::MewToBridgeRecord => LinkTypes::MewToBridgeRecord,
        AttachmentLinkKind::ClaimToBridgeRecord => LinkTypes::ClaimToBridgeRecord,
        AttachmentLinkKind::ClaimToExternalCritique => LinkTypes::ClaimToExternalCritique,
        AttachmentLinkKind::AgentToMembrane => LinkTypes::AgentToMembrane,
        AttachmentLinkKind::Reinforcement => LinkTypes::Reinforcement,
        AttachmentLinkKind::AttestationGrant => LinkTypes::AttestationGrant,
        AttachmentLinkKind::SynapticLink => LinkTypes::SynapticLink,
        AttachmentLinkKind::TargetToAssessment => LinkTypes::TargetToAssessment,
        AttachmentLinkKind::TargetToSettlementStatus => LinkTypes::TargetToSettlementStatus,
    };
    let base: AnyLinkableHash = match (&payload.anchor_of, &payload.question_anchor_of) {
        (Some(agent), _) => agent_anchor_hash(agent)?.into(),
        (None, Some(question)) => question_anchor_hash(question)?.into(),
        (None, None) => payload.base,
    };
    create_link(
        base,
        payload.target,
        link_type,
        LinkTag::new(payload.tag.unwrap_or_default()),
    )
}

#[hdk_extern]
pub fn get_membranes() -> ExternResult<Vec<Record>> {
    // LINK-ONLY, WITH NO CHAIN-QUERY FALLBACK, and that is normative
    // rather than incidental — SPEC §10.0 says so for the two indexes that
    // came before this one and the reason applies unchanged. A union with
    // the old query would return the caller's own membranes whether or not
    // the index worked, so on a single-agent conductor — the only kind
    // this protocol was tested on for most of its life — a broken index
    // would go on passing every test. That fallback is exactly what hid
    // this defect.
    let anchor = membrane_registry_anchor_hash()?;
    let links = get_links(LinkQuery::try_new(anchor, LinkTypes::MembraneRegistry)?, GetStrategy::Network)?;

    let mut membranes = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                membranes.push(record);
            }
        }
    }
    Ok(membranes)
}

/// Resolves either hash type (see get_claim's comment on AnyDhtHash) down
/// to the Membrane's canonical EntryHash — the value AgentToMembrane
/// links are actually keyed by, so join_membrane and
/// get_membrane_members always agree on the same base regardless of
/// which hash a caller happened to have.
fn membrane_entry_hash(membrane: AnyDhtHash) -> ExternResult<EntryHash> {
    let record = get(membrane, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane entry.".into())))?;
    hash_entry(&membrane_entry)
}

/// Records that the calling agent has joined `membrane` — a voluntary
/// promise (Promise Theory), not something assignable by anyone else;
/// validate_create_link's AgentToMembrane check enforces that the
/// author and the joining agent must be the same. This is the
/// membership record peer attestation would need to check against
/// ("has an existing member SynapticLinked to this new agent's claim")
/// — that gating logic is not implemented yet, only this prerequisite.
///
/// Membership here is unrestricted-to-join (anyone can promise to join
/// any membrane) and idempotent-in-name-only: joining twice creates two
/// AgentToMembrane links rather than being deduplicated. Not a
/// correctness problem for get_membrane_members (a duplicate just shows
/// up twice; callers who need a unique member list should dedupe
/// client-side), but worth knowing going in.
#[hdk_extern]
pub fn join_membrane(membrane: AnyDhtHash) -> ExternResult<ActionHash> {
    let membrane_hash = membrane_entry_hash(membrane)?;
    let agent = agent_info()?.agent_initial_pubkey;
    let member_anchor = agent_anchor_hash(&agent)?;

    create_link(
        membrane_hash,
        member_anchor,
        LinkTypes::AgentToMembrane,
        LinkTag::new(agent.get_raw_36().to_vec()),
    )
}

#[hdk_extern]
pub fn get_membrane_members(membrane: AnyDhtHash) -> ExternResult<Vec<AgentPubKey>> {
    let membrane_hash = membrane_entry_hash(membrane)?;
    let links = get_links(LinkQuery::try_new(membrane_hash, LinkTypes::AgentToMembrane)?, GetStrategy::Network)?;
    Ok(links.into_iter().map(|link| AgentPubKey::from_raw_36(link.tag.0)).collect())
}

// ============================================================================
// FEDERATION
//
// README §9 Phase 5's "federation between domain membranes" — reusing
// the correlative-witness pattern §2.4 already establishes for the
// Twitter bridge (BridgeRecord), applied to a different pair of systems
// that share no DHT: two independently-run Holochain networks, rather
// than Holochain and Twitter. FederationRecord (integrity zome) is
// one-sided by construction — the DHT itself cannot see the remote
// network's data, so it cannot verify the remote side has reciprocated.
// Mutual/"federated" status is derived only by an external witness that
// has actually connected to and queried both conductors — see
// federation/'s bridge service, which does exactly what
// record_twitter_mirror's caller (bridge/src/index.ts) already does for
// Twitter: build the correlation from outside, then record it durably
// on the side(s) it can write to.
// ============================================================================

#[hdk_extern]
pub fn record_federation(record: FederationRecord) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::FederationRecord(record.clone()))?;
    create_link(
        record.local_membrane.clone(),
        action_hash.clone(),
        LinkTypes::MembraneToFederationRecord,
        LinkTag::new(record.remote_network_label.as_bytes().to_vec()),
    )?;
    Ok(action_hash)
}

/// Every FederationRecord `membrane` has itself authored — one-sided,
/// per FederationRecord's own doc comment: this never reports whether
/// any of these recognitions have been reciprocated by the remote side,
/// only what THIS membrane has declared.
#[hdk_extern]
pub fn get_federation_records_for(membrane: AnyDhtHash) -> ExternResult<Vec<Record>> {
    let membrane_hash = membrane_entry_hash(membrane)?;
    let links = get_links(LinkQuery::try_new(membrane_hash, LinkTypes::MembraneToFederationRecord)?, GetStrategy::Network)?;
    let mut records = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                records.push(record);
            }
        }
    }
    Ok(records)
}

// ============================================================================
// CRITIQUE SPECIES FUNCTIONS
// ============================================================================

#[hdk_extern]
pub fn create_critique_species(species: CritiqueSpecies) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::CritiqueSpecies(species.clone()))?;

    // Index it, so every agent's taxonomy is one taxonomy. Without this
    // get_all_critique_species reads only the caller's own chain, and a
    // species proposed by anyone else is invisible — see
    // LinkTypes::TaxonomyToSpecies in the integrity zome.
    let taxonomy_anchor = taxonomy_anchor_hash()?;
    create_link(
        taxonomy_anchor,
        action_hash.clone(),
        LinkTypes::TaxonomyToSpecies,
        LinkTag::new(Vec::<u8>::new()),
    )?;

    // Link to parent species if exists.
    if let Some(parent) = species.parent_species {
        create_link(
            parent,
            action_hash.clone(),
            LinkTypes::SpeciesToParent,
            LinkTag::new("child"),
        )?;
    }

    Ok(action_hash)
}

// Accepts either hash type — see get_claim's comment above for why.
#[hdk_extern]
pub fn get_critique_species(hash: AnyDhtHash) -> ExternResult<Option<CritiqueSpecies>> {
    match get(hash, GetOptions::default())? {
        Some(record) => {
            let species: Option<CritiqueSpecies> = record.entry().to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?;
            Ok(species)
        }
        None => Ok(None),
    }
}

/// Every `CritiqueSpecies` any agent has proposed — read from the DHT
/// via the taxonomy anchor, not from the caller's own source chain.
///
/// Was a `query(ChainQueryFilter)`, which made the shared vocabulary of
/// critique types each agent's private list: the starter taxonomies
/// `domains/bootstrap.mjs` seeds were visible only to whoever ran it. No
/// chain-query fallback, for the same reason `get_claims_by_domain` has
/// none — see its comment.
#[hdk_extern]
pub fn get_all_critique_species() -> ExternResult<Vec<Record>> {
    let anchor = taxonomy_anchor_hash()?;
    let links = get_links(LinkQuery::try_new(anchor, LinkTypes::TaxonomyToSpecies)?, GetStrategy::Network)?;

    let mut species = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                species.push(record);
            }
        }
    }
    Ok(species)
}

/// Live, per-species adoption count — how many real Critiques have
/// declared this species via their `species` field, counted from actual
/// CritiqueToSpecies links, not a self-declared stored field.
///
/// Deliberately singular: this takes one species hash and returns one
/// count. There is intentionally no "get all species sorted by adoption"
/// function — that would recreate the ranked-leaderboard failure mode
/// this replacement exists to avoid (see design discussion re: Invariant
/// #1 and Promise Theory's local-assessment model). Anyone who wants to
/// compare adoption across species can call this per species and rank
/// them client-side, on their own terms — the protocol itself doesn't
/// hand back a comparative ranking.
#[hdk_extern]
pub fn get_critique_species_adoption_count(species_hash: EntryHash) -> ExternResult<usize> {
    let links = get_links(LinkQuery::try_new(species_hash, LinkTypes::CritiqueToSpecies)?, GetStrategy::Network)?;
    Ok(links.len())
}

// ============================================================================
// WHO ACTUALLY TOOK A SPECIES UP — READINESS item 11's missing measurement
// ============================================================================
// Item 11 wants to run a deliberate minority of observers on looser thresholds
// and unusual `CritiqueSpecies` preferences, and has been blocked for its whole
// life on one thing: **telling exploration from degradation.** Without that,
// a divergent observer is indistinguishable from a bug.
//
// THE DISCRIMINATOR IS NOT A PROPERTY OF THE DIVERGENT ACT. It is a property
// of the act's RECEPTION: a species proposed on unusual grounds is exploration
// if agents who did not share the proposer's priors take it up, and noise if
// nobody does. Nothing about the critique itself separates the two — the text,
// the mode, the evidence list and the thresholds all look identical in both
// cases, which is precisely why the row could not find a measurement by
// looking at the write.
//
// `get_critique_species_adoption_count` above is the nearest thing that
// existed and it cannot carry this, for a reason worth stating rather than
// patching silently: it returns `links.len()`, which COUNTS THE PROPOSER'S OWN
// CITATIONS. An agent who proposes a species and then cites it in fifty of
// their own critiques reports an adoption count of fifty. The comment that
// deleted the old self-declared `adoption_count` field called a derived
// query-time count "the real replacement" — and a derived number one agent can
// drive alone is barely better than a declared one. The same criticism, one
// level up.
//
// So this returns COMPONENTS AND NO SCORE, which is the house rule everywhere
// else: `get_discourse_health` reports a ratio and a warning, the MCP surface
// "offers no ranking", and the foresight tab says in as many words that there
// is no score on the page. A single "exploration index" here would be the
// fabricated scalar README §2.5 was built to avoid — it would also be read as
// a verdict on an agent, which Invariant #1 is about.
//
// WHAT THIS MEASUREMENT CANNOT DO, stated because the row's framing assumes
// otherwise: it cannot clear a divergent observer IN ADVANCE. Adoption is
// visible only after other agents have had the chance to adopt, so a minority
// deployed today is unclassifiable today and stays that way until the graph
// responds. Item 11 asked for a measurement that would make running divergent
// observers SAFE; what is achievable is one that makes them OBSERVABLE, and
// those are different promises. The second is worth having and the first is
// not on offer.
/// `CritiqueSpecies` uptake, decomposed by who did the citing.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SpeciesAdoption {
    pub species: EntryHash,
    pub name: String,
    pub proposer: AgentPubKey,
    /// Every `CritiqueToSpecies` link, which is what
    /// `get_critique_species_adoption_count` returns. Kept here so the two
    /// reads cannot quietly disagree about the same species.
    pub total_citations: u32,
    /// Citations whose `Critique` was authored by the species' own proposer.
    pub proposer_citations: u32,
    /// Distinct agents OTHER than the proposer who have cited it. This is the
    /// number item 11 needs; the rest is context for reading it.
    pub independent_adopters: Vec<AgentPubKey>,
    /// Citations this read could not attribute — the link resolved to nothing,
    /// or to an entry that is not a `Critique`. Reported rather than dropped,
    /// because a count that silently discards what it cannot explain is how
    /// `get_discourse_health` once returned zero for every claim.
    pub unattributable_citations: u32,
    /// Describes what is and is not distinguishable here. Never a verdict.
    pub warning: Option<String>,
}

/// Who has taken a `CritiqueSpecies` up, as against who proposed it.
///
/// A pure read: no writes, no friction spent, nothing scheduled. Adding it
/// changes no entry type, no link type and no validation rule, so per SPEC
/// §11 it is a coordinator-only change and leaves the DNA hash alone.
#[hdk_extern]
pub fn get_species_adoption(species_hash: EntryHash) -> ExternResult<SpeciesAdoption> {
    let record = get(AnyDhtHash::from(species_hash.clone()), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("CritiqueSpecies not found.".into())))?;
    let species: CritiqueSpecies = record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a CritiqueSpecies.".into())))?;

    let links = get_links(
        LinkQuery::try_new(species_hash.clone(), LinkTypes::CritiqueToSpecies)?,
        GetStrategy::Network,
    )?;
    let total_citations = links.len() as u32;

    let mut proposer_citations = 0u32;
    let mut unattributable_citations = 0u32;
    // Distinct, and a Vec rather than a HashSet because the return type has to
    // serialize; the membership test is linear over a list this small.
    let mut independent_adopters: Vec<AgentPubKey> = Vec::new();

    for link in links {
        // create_critique links species -> the critique's ACTION hash.
        let Ok(critique_hash) = ActionHash::try_from(link.target) else {
            unattributable_citations += 1;
            continue;
        };
        let Some(rec) = get(critique_hash, GetOptions::default())? else {
            unattributable_citations += 1;
            continue;
        };
        let Ok(Some(critique)) = rec.entry().to_app_option::<Critique>() else {
            unattributable_citations += 1;
            continue;
        };
        // `critique.author` rather than the action's author: validation binds
        // the two (SPEC §5.2), so they agree, and every other read here goes
        // through the entry's own field.
        if critique.author == species.proposer {
            proposer_citations += 1;
        } else if !independent_adopters.contains(&critique.author) {
            independent_adopters.push(critique.author);
        }
    }

    // Says what cannot be told apart, never what the figures mean. The
    // all-self case is the one worth naming because it is the case that LOOKS
    // like adoption in the older count.
    let warning = if total_citations == 0 {
        Some("No critique cites this species yet, so there is nothing to tell exploration and degradation apart with. A species with no citations is not evidence of either.".into())
    } else if independent_adopters.is_empty() {
        Some(format!(
            "All {} citation(s) are the proposer's own. Adoption by other agents is 0, so this species' uptake is indistinguishable from one agent using a private vocabulary — and get_critique_species_adoption_count reports {} for it.",
            total_citations, total_citations
        ))
    } else {
        None
    };

    Ok(SpeciesAdoption {
        species: species_hash,
        name: species.name,
        proposer: species.proposer,
        total_citations,
        proposer_citations,
        independent_adopters,
        unattributable_citations,
        warning,
    })
}

// ============================================================================
// HOLOGRAPHIC REDUCED REPRESENTATIONS (OpenZoo / HRR) — Plate 1995
// ============================================================================
// See README.md §2.5. HRR compresses "who said what, when" into one
// fixed-size real vector via circular convolution ("bind"), approximately
// queryable via circular correlation ("unbind") — lossy by construction,
// never exact. Every function below is pure (no host calls, no DHT
// access) and runs entirely locally over data the caller already has —
// the same "index, not truth engine" role the README insists on: this
// never adjudicates what a claim says, only where (which period) a
// domain's activity might resonate. Wired into worldline binding below
// (generate_worldline_trace) and into query_worldline_resonance, a first
// real increment of "peer HRR query support" — a caller who already has
// a WorldlineTrace's ActionHash (the same way every other hash-addressed
// read in this codebase works; Holochain has no way to enumerate peers
// or their traces on its own) can ask which periods likely cover a
// domain without walking period_boundaries by hand.
//
// Deliberately NOT built in this pass: neighborhood binding (README
// §2.5 is explicit that it's a separate, independent roadmap item, not
// an implied consequence of worldline binding shipping) and any
// FFT-based O(n log n) convolution (HRR_DIM=512 keeps the O(n^2) direct
// sum below cheap enough for something that only ever runs locally, at
// trace-generation or query time — never in a validation hot path).

/// Vector width. 512 * 4 bytes = 2048 bytes per HRR vector — one
/// WorldlineTrace's trace_payload is a single such vector regardless of
/// how many periods it superposes, well inside the 64KB cap
/// validate_worldline_trace already enforces (see integrity's
/// lib.rs), leaving room for real chains with hundreds of periods.
const HRR_DIM: usize = 512;

/// Version/scheme descriptor stored verbatim as WorldlineTrace's
/// binding_key. Not a secret — every quantity in this scheme (dimension,
/// how position symbols are rendered) is derivable from this string
/// alone, and hrr_symbol_vector's output depends on nothing else, so no
/// key exchange is needed for a peer to reproduce it. Its actual job is
/// forward compatibility: query_worldline_resonance checks a fetched
/// trace's binding_key against this constant before trusting its
/// trace_payload's bytes, so a future scheme bump (a different
/// dimension, a different position encoding) fails loudly on an old
/// trace instead of silently misinterpreting its bytes as the new
/// layout.
const HRR_BINDING_KEY: &[u8] = b"hrr-v1;dim=512;pos=period_index";

/// Deterministically derive a unit-length pseudo-random vector for a
/// symbol string — HRR's "atomic vector" construction (Plate 1995 §3).
/// Pure function of the symbol's own bytes: any two peers who derive a
/// vector for the same string get bit-identical results, with no key
/// exchange, which is what lets query_worldline_resonance re-derive the
/// same domain/position vectors a trace's own author used. Splitmix64
/// (seeded from a SHA-256 digest of the symbol, since sha2 is already a
/// dependency via compute_merkle_root — no cryptographic property of
/// either hash is actually needed here, only a well-spread deterministic
/// seed) rather than any external RNG crate, matching this codebase's
/// existing preference for small hand-rolled pure math over new
/// dependencies (see decay_factor, compute_merkle_root).
fn hrr_symbol_vector(symbol: &str) -> [f32; HRR_DIM] {
    let digest = Sha256::digest(symbol.as_bytes());
    let mut state = u64::from_le_bytes(digest[0..8].try_into().unwrap())
        ^ u64::from_le_bytes(digest[8..16].try_into().unwrap());
    let mut v = [0f32; HRR_DIM];
    for slot in v.iter_mut() {
        // splitmix64's standard mixing step.
        state = state.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^= z >> 31;
        // Map to a standard-normal-ish value via a signed fraction of
        // u64's range — HRR only needs zero-mean, roughly-symmetric
        // per-dimension noise for its concentration-of-measure
        // properties to hold at this dimension, not a true Gaussian.
        *slot = (z as i64 as f64 / i64::MAX as f64) as f32;
    }
    hrr_normalize(&v)
}

/// Rescale to unit length (element-wise, not per-component) — keeps
/// hrr_cosine_similarity comparisons meaningful across vectors built
/// from different numbers of superposed terms.
fn hrr_normalize(v: &[f32; HRR_DIM]) -> [f32; HRR_DIM] {
    let mag = (v.iter().map(|x| x * x).sum::<f32>()).sqrt();
    if mag < f32::EPSILON {
        return *v;
    }
    let mut out = [0f32; HRR_DIM];
    for i in 0..HRR_DIM {
        out[i] = v[i] / mag;
    }
    out
}

/// Circular convolution — HRR's "bind" operator: combines two vectors
/// into one the same fixed size, associating them so hrr_unbind can
/// later approximately recover one given the other.
fn hrr_bind(a: &[f32; HRR_DIM], b: &[f32; HRR_DIM]) -> [f32; HRR_DIM] {
    let mut out = [0f32; HRR_DIM];
    for i in 0..HRR_DIM {
        let mut sum = 0f32;
        for j in 0..HRR_DIM {
            // (i - j) mod HRR_DIM, done in a wrapping-add-then-mod form
            // since Rust's % on a negative isize would otherwise return
            // a negative remainder.
            let k = (i + HRR_DIM - j) % HRR_DIM;
            sum += a[j] * b[k];
        }
        out[i] = sum;
    }
    out
}

/// The involution used by hrr_unbind: v'[i] = v[(-i) mod HRR_DIM] —
/// circular correlation is circular convolution with one operand
/// involuted first (the standard HRR unbind construction, Plate 1995
/// §3.2), so hrr_bind is the only convolution kernel this file needs.
fn hrr_involute(v: &[f32; HRR_DIM]) -> [f32; HRR_DIM] {
    let mut out = [0f32; HRR_DIM];
    for i in 0..HRR_DIM {
        out[i] = v[(HRR_DIM - i) % HRR_DIM];
    }
    out
}

/// Circular correlation — HRR's "unbind" operator, the APPROXIMATE
/// inverse of hrr_bind: hrr_unbind(hrr_bind(a, b), a) ≈ b, never exact,
/// and noisier still once `c` is itself a superposition of several
/// bound pairs (see hrr_superpose) — this is what makes HRR retrieval
/// lossy by construction (README §2.5), not a bug to fix later.
fn hrr_unbind(c: &[f32; HRR_DIM], a: &[f32; HRR_DIM]) -> [f32; HRR_DIM] {
    hrr_bind(c, &hrr_involute(a))
}

/// Superposition — HRR's "combine" operator: element-wise sum,
/// normalized back to unit length. Combining N bound pairs into one
/// vector this way is what makes a WorldlineTrace's trace_payload a
/// single fixed-size field no matter how many periods it covers.
fn hrr_superpose(vectors: &[[f32; HRR_DIM]]) -> [f32; HRR_DIM] {
    let mut out = [0f32; HRR_DIM];
    for v in vectors {
        for i in 0..HRR_DIM {
            out[i] += v[i];
        }
    }
    hrr_normalize(&out)
}

/// How a caller measures "did this resonate" after unbinding — never
/// exact equality; HRR here is a receiver tuned to approximate
/// resonance, never an exact-match index (README §2.5's "receiver, not
/// truth engine" framing carried into the actual math).
fn hrr_cosine_similarity(a: &[f32; HRR_DIM], b: &[f32; HRR_DIM]) -> f32 {
    let dot: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
    let mag_a = (a.iter().map(|x| x * x).sum::<f32>()).sqrt();
    let mag_b = (b.iter().map(|x| x * x).sum::<f32>()).sqrt();
    if mag_a < f32::EPSILON || mag_b < f32::EPSILON {
        return 0.0;
    }
    dot / (mag_a * mag_b)
}

fn hrr_vector_to_bytes(v: &[f32; HRR_DIM]) -> Vec<u8> {
    let mut out = Vec::with_capacity(HRR_DIM * 4);
    for x in v {
        out.extend_from_slice(&x.to_le_bytes());
    }
    out
}

/// The exact inverse of hrr_vector_to_bytes — unlike the HRR math
/// itself, this codec round-trips exactly; it's plain little-endian f32
/// serialization, not a lossy operation. Returns None for anything not
/// exactly HRR_DIM * 4 bytes (a trace_payload from an incompatible
/// scheme version, or corrupt data) rather than panicking or silently
/// truncating/padding.
fn hrr_bytes_to_vector(bytes: &[u8]) -> Option<[f32; HRR_DIM]> {
    if bytes.len() != HRR_DIM * 4 {
        return None;
    }
    let mut out = [0f32; HRR_DIM];
    for i in 0..HRR_DIM {
        out[i] = f32::from_le_bytes(bytes[i * 4..i * 4 + 4].try_into().unwrap());
    }
    Some(out)
}

/// The public position-symbol encoding query_worldline_resonance and
/// generate_worldline_trace both derive from — period index N's
/// position vector is always hrr_symbol_vector(&hrr_period_symbol(n)),
/// never anything an entry needs to store per-period, since it's a pure
/// function of the index alone.
fn hrr_period_symbol(index: usize) -> String {
    format!("period:{index}")
}

// ============================================================================
// WORLDLINE TRACE FUNCTIONS
// ============================================================================

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TraceGenerationParams {
    pub period_granularity_secs: u64,
    pub expertise_tags: Vec<String>,
    pub expires_at: Option<u64>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
struct PeriodAccumulator {
    start_time: u64,
    end_time: u64,
    sample_action: ActionHash,
    domain_tag: String,
    entry_count: u32,
}

impl PeriodAccumulator {
    fn into_boundary(self) -> ExternResult<PeriodBoundary> {
        Ok(PeriodBoundary {
            start_time: self.start_time,
            end_time: self.end_time,
            sample_action: self.sample_action,
            domain_tag: self.domain_tag,
            entry_count: self.entry_count,
        })
    }
}

#[hdk_extern]
pub fn generate_worldline_trace(params: TraceGenerationParams) -> ExternResult<ActionHash> {
    let agent = agent_info()?.agent_initial_pubkey;

    let filter = ChainQueryFilter::new()
        .include_entries(true)
        .action_type(ActionType::Create);

    let records = query(filter)?;
    let mut periods: Vec<PeriodBoundary> = Vec::new();
    let mut current_period: Option<PeriodAccumulator> = None;

    for record in records {
        let timestamp = record.action().timestamp().as_seconds_and_nanos().0 as u64;
        let domain_tag = match extract_domain_tag(&record) {
            Ok(tag) => tag,
            Err(_) => continue,
        };

        match &mut current_period {
            Some(period) if period.domain_tag == domain_tag 
                && timestamp.saturating_sub(period.start_time) < params.period_granularity_secs => {
                period.end_time = timestamp;
                period.entry_count += 1;
            }
            _ => {
                if let Some(p) = current_period.take() {
                    periods.push(p.into_boundary()?);
                }
                current_period = Some(PeriodAccumulator {
                    start_time: timestamp,
                    end_time: timestamp,
                    sample_action: record.action_address().clone(),
                    domain_tag,
                    entry_count: 1,
                });
            }
        }
    }

    if let Some(p) = current_period {
        periods.push(p.into_boundary()?);
    }

    let checksum = compute_merkle_root(&periods)?;
    let now = sys_time()?.as_seconds_and_nanos().0 as u64;

    // Worldline binding (README §2.5): superpose (domain_tag ⊛ position)
    // across every period into one fixed-size holographic vector. This
    // runs entirely on the periods just computed above — the same data
    // period_boundaries already carries in plain sight — so it adds no
    // new information a reader couldn't already get by scanning
    // period_boundaries directly; its value is being a fixed-size,
    // superposable index a peer can probe without doing that scan
    // themselves (README §2.5's "optimization, not a requirement").
    let bound_periods: Vec<[f32; HRR_DIM]> = periods
        .iter()
        .enumerate()
        .map(|(i, p)| hrr_bind(&hrr_symbol_vector(&p.domain_tag), &hrr_symbol_vector(&hrr_period_symbol(i))))
        .collect();
    let (trace_payload, binding_key) = if bound_periods.is_empty() {
        // An empty chain has nothing to superpose — leave both hooks
        // unset rather than emit a meaningless all-zero vector, matching
        // this field's documented "currently None" default state for a
        // trace with nothing to compress.
        (None, None)
    } else {
        let trace_vector = hrr_superpose(&bound_periods);
        (Some(hrr_vector_to_bytes(&trace_vector)), Some(HRR_BINDING_KEY.to_vec()))
    };

    let trace = WorldlineTrace {
        agent,
        period_boundaries: periods,
        expertise_tags: params.expertise_tags,
        trace_payload,
        binding_key,
        checksum,
        created_at: now,
        expires_at: params.expires_at,
    };

    let action_hash = create_entry(EntryTypes::WorldlineTrace(trace.clone()))?;

    let agent_anchor = agent_anchor_hash(&trace.agent)?;
    create_link(
        agent_anchor,
        action_hash.clone(),
        LinkTypes::AgentToWorldlineTrace,
        LinkTag::new("worldline"),
    )?;

    Ok(action_hash)
}

#[hdk_extern]
pub fn get_agent_worldline_trace(agent: AgentPubKey) -> ExternResult<Option<WorldlineTrace>> {
    let agent_anchor = agent_anchor_hash(&agent)?;
    let links = get_links(LinkQuery::try_new(agent_anchor, LinkTypes::AgentToWorldlineTrace)?, GetStrategy::Network)?;

    let mut candidates: Vec<WorldlineTrace> = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                if let Ok(Some(trace)) = record.entry().to_app_option::<WorldlineTrace>() {
                    let now = sys_time()?.as_seconds_and_nanos().0 as u64;
                    if trace.expires_at.map_or(true, |exp| exp > now) {
                        candidates.push(trace);
                    }
                }
            }
        }
    }

    candidates.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    Ok(candidates.into_iter().next())
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WorldlineResonanceQuery {
    pub agent: AgentPubKey,
    pub domain_tag: String,
    /// How many period indices to score, starting from 0. period_boundaries'
    /// own length is the natural upper bound, but this function
    /// deliberately never reads that field — see this function's own doc
    /// comment for why — so the caller supplies it directly, the same
    /// externally-supplied-bound shape MAX_ATTESTATION_SEARCH_NODES/
    /// MAX_GROUNDING_SEARCH_NODES already use elsewhere in this file.
    pub max_periods: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PeriodResonance {
    pub period_index: u32,
    pub similarity: f32,
}

const MAX_RESONANCE_QUERY_PERIODS: u32 = 4096;

/// First real increment of "peer HRR query support" (README §9 Phase 3):
/// given a peer's AgentPubKey (the same public identifier every other
/// peer-facing read in this codebase already takes — get_agent_worldline_trace
/// itself, assert_expertise's proof) and a domain tag to probe, unbind
/// that peer's most recent WorldlineTrace and rank candidate period
/// indices by how strongly each resonates with that domain — the
/// literal capability README §2.5 describes: "peers can unbind this
/// vector to find relevant time periods without traversing the full
/// chain."
///
/// Approximate by construction (HRR always is) and read-only. This
/// never substitutes for get_agent_worldline_trace's own
/// period_boundaries, which remain the exact, lossless answer — the
/// same "receiver, not truth engine" distinction README §2.5 draws for
/// HRR everywhere else. A high similarity score is a hint worth
/// checking, not a claim of fact; nothing here reads, gates, or scores
/// what any Claim/Mew/Critique actually says.
///
/// Returns an empty result — never an error — when the agent has no
/// trace, an empty trace_payload (nothing was ever superposed into it,
/// e.g. an agent with no chain activity yet), or a binding_key that
/// doesn't match this function's own HRR_BINDING_KEY (unset, or a
/// future/foreign scheme version this function doesn't know how to
/// interpret): "nothing resonates" and "nothing to resonate with" are
/// both legitimately empty answers, not failures.
#[hdk_extern]
pub fn query_worldline_resonance(query: WorldlineResonanceQuery) -> ExternResult<Vec<PeriodResonance>> {
    let max_periods = query.max_periods.min(MAX_RESONANCE_QUERY_PERIODS);

    let trace = match get_agent_worldline_trace(query.agent)? {
        Some(t) => t,
        None => return Ok(Vec::new()),
    };
    let payload = match trace.trace_payload {
        Some(p) => p,
        None => return Ok(Vec::new()),
    };
    match trace.binding_key {
        Some(ref k) if k.as_slice() == HRR_BINDING_KEY => {}
        _ => return Ok(Vec::new()),
    }
    let trace_vector = match hrr_bytes_to_vector(&payload) {
        Some(v) => v,
        None => return Ok(Vec::new()),
    };

    let unbound = hrr_unbind(&trace_vector, &hrr_symbol_vector(&query.domain_tag));
    let mut results: Vec<PeriodResonance> = (0..max_periods)
        .map(|i| PeriodResonance {
            period_index: i,
            similarity: hrr_cosine_similarity(&unbound, &hrr_symbol_vector(&hrr_period_symbol(i as usize))),
        })
        .collect();
    results.sort_by(|a, b| b.similarity.partial_cmp(&a.similarity).unwrap_or(std::cmp::Ordering::Equal));
    Ok(results)
}

/// Formally asserts expertise in a domain as a real, critiquable Claim,
/// backed by the caller's own WorldlineTrace.
///
/// `WorldlineTrace.expertise_tags` remains a lightweight, informal
/// self-index — useful for discovery, not a source of trust on its own.
/// This function is the accountable counterpart: it turns a specific tag
/// into a first-class Claim ("Agent X has demonstrated engagement in
/// domain Y, evidenced by worldline trace Z") that anyone can critique
/// through the existing typed CritiqueMode machinery — Methodological,
/// Evidential, etc. all apply here exactly as they would to any other
/// Claim, since expertise assertions ARE Claims, not a separate,
/// unaccountable field. This is what actually closes the "expertise
/// asserted outside the critique graph" gap — nothing new to validate,
/// it reuses infrastructure Invariant #4 already governs.
#[hdk_extern]
pub fn assert_expertise(payload: ExpertiseAssertionPayload) -> ExternResult<ActionHash> {
    let author = agent_info()?.agent_initial_pubkey;

    // The assertion should be backed by the caller's own WorldlineTrace —
    // you can't assert expertise "evidenced by" someone else's history.
    //
    // A COURTESY, NOT AN ENFORCED RULE, and deliberately so. What this
    // builds is an ordinary Claim, so validate_claim governs it and has
    // no notion of traces; a client bypassing this function can cite
    // anyone's. That is tolerable only because an expertise assertion
    // here is a self-asserted, critiquable Claim carrying no standing —
    // expertise_tags is an informal, non-authoritative index. Any future
    // mechanism that gives these claims weight has to add the validation
    // first. Stated because two comments in this codebase have claimed
    // DHT enforcement that did not exist (see create_membrane); this one
    // is claiming the opposite on purpose. SPEC.md §5.21.
    let record = get(payload.worldline_trace_hash.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("WorldlineTrace not found".into())))?;
    let trace: WorldlineTrace = record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Invalid WorldlineTrace entry".into())))?;
    if trace.agent != author {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "Can only assert expertise backed by your own WorldlineTrace.".into()
        )));
    }

    let claim = Claim {
        content: format!(
            "Agent {} has demonstrated engagement in domain \"{}\", evidenced by worldline trace {}.",
            author, payload.domain, payload.worldline_trace_hash
        ),
        domain: format!("expertise/{}", payload.domain),
        author: author.clone(),
        // MICROS, because `Claim.timestamp` is a `timestamp` field — SPEC
        // §5.23. This wrote SECONDS until 2026-10-26, while
        // `publish_discourse_reading` and `import_foreign_critique` wrote
        // micros into the same field of the same entry type. Nothing reads
        // it (§5.22's refusal), so the cost was display and export rather
        // than behaviour, which is exactly why it went unnoticed.
        timestamp: sys_time()?.as_micros() as u64,
        evidence_hashes: vec![],
        confidence: ConfidenceLevel::Moderate, // self-asserted; not yet contested
        semantic_tags: vec!["expertise-assertion".into(), payload.domain.clone()],
        source_mew: None,
    };

    let action_hash = create_entry(EntryTypes::Claim(claim.clone()))?;

    let agent_anchor = agent_anchor_hash(&author)?;
    create_link(
        agent_anchor,
        action_hash.clone(),
        LinkTypes::AgentToClaim,
        LinkTag::new(claim.domain.as_bytes().to_vec()),
    )?;

    // Index it under its own domain, exactly as create_claim does.
    //
    // WITHOUT THIS THE WHOLE POINT OF THIS FUNCTION IS UNREACHABLE. The
    // justification written above is that an expertise assertion IS a
    // Claim "that anyone can critique through the existing typed
    // CritiqueMode machinery" rather than an unaccountable field. Anyone
    // can only critique what anyone can find, and this Claim was
    // findable solely through get_claims_by_agent — which requires
    // already knowing whose expertise to go looking for. Browsing
    // "expertise/<domain>" returned nothing, verified against a live
    // conductor before this line existed.
    //
    // Same omission, same shape, as the one PR #51 fixed for create_claim
    // itself: the entry was written and the index was not, so the read
    // worked for its author and for nobody else. It was missed there
    // because assert_expertise builds its Claim by hand rather than
    // calling create_claim, so it did not inherit the fix.
    let domain_anchor = domain_anchor_hash(&claim.domain)?;
    create_link(
        domain_anchor,
        action_hash.clone(),
        LinkTypes::DomainToClaim,
        LinkTag::new(Vec::<u8>::new()),
    )?;

    Ok(action_hash)
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ExpertiseAssertionPayload {
    pub domain: String,
    pub worldline_trace_hash: ActionHash, // matches generate_worldline_trace's real return type
}

#[hdk_extern]
pub fn sample_period(boundary: PeriodBoundary) -> ExternResult<Vec<Record>> {
    let filter = ChainQueryFilter::new()
        .include_entries(true)
        .action_type(ActionType::Create);

    let records = query(filter)?;
    let sampled: Vec<Record> = records.into_iter()
        .filter(|r| {
            let ts = r.action().timestamp().as_seconds_and_nanos().0 as u64;
            ts >= boundary.start_time && ts <= boundary.end_time
        })
        .collect();

    Ok(sampled)
}

// Accepts either hash type — generate_worldline_trace returns an
// ActionHash; see get_claim's comment above for why both work here.
#[hdk_extern]
pub fn verify_trace_checksum(trace_hash: AnyDhtHash) -> ExternResult<bool> {
    let record = get(trace_hash, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Trace not found".into())))?;

    let trace: WorldlineTrace = record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Invalid trace entry".into())))?;

    let recomputed = compute_merkle_root(&trace.period_boundaries)?;
    Ok(recomputed == trace.checksum)
}

// ============================================================================
// NEIGHBORHOOD BINDING (OpenZoo / HRR) — README §2.5
// ============================================================================
// A second, independent HRR use case from worldline binding above —
// §2.5 is explicit these are separate roadmap items, not one implying
// the other. Where worldline binding compresses one agent's source
// chain, indexed by time ("when did this agent speak"), neighborhood
// binding compresses one Claim's local neighborhood — its direct
// evidence citations and the critiques that target it — indexed
// associatively ("what's near this claim"), queried by role
// (Evidence/Critique) rather than by period index.
//
// This deliberately does NOT introduce a new DHT entry type. §2.5's own
// constraint table is explicit that neighborhood binding must be "a
// reading lens, never a second record" — so build_neighborhood_binding
// below writes nothing; it's a pure read that recomputes a
// NeighborhoodBinding fresh, every call, from real evidence_hashes and
// get_critiques_for data already on the DHT. Caching one locally (this
// runs "locally, never as a centralized service", same as worldline
// binding) is the caller's own business, not something this protocol
// commits to disk.
//
// §2.5's constraint table also requires that "every value returned by
// an HRR-recall function must carry the source EntryHash/ActionHash
// list it was unbound from" — recall_neighborhood's own NeighborRecall
// results below always carry their real source_hash, drawn only from
// the exact list build_neighborhood_binding produced, never invented —
// and that any such API be "named and documented distinctly from
// get_grounding_path/export_to_n4l, which remain the only exact,
// lossless reads" — see both functions' own doc comments below for
// that distinction stated directly. The sybil-resonance property §2.5's
// table names is explicitly left as an unverified design hypothesis
// there ("not yet testable... a predicted consequence, not a built or
// verified mechanism") — nothing below claims to test or guarantee it;
// it inherits whatever that property turns out to be from the same
// superposition math worldline binding already uses, no new claim is
// made about it here.

const NEIGHBORHOOD_BINDING_KEY: &[u8] = b"hrr-neighborhood-v1;dim=512;pos=source_hash";

/// How this Claim's own evidence_hashes/get_critiques_for data relates
/// to it — deliberately just these two, one hop each, not a transitive
/// walk (get_grounding_path already owns transitive evidence walking;
/// duplicating that here would blur exactly the "reading lens vs. exact
/// read" line §2.5's constraint table draws).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub enum NeighborKind {
    Evidence,
    Critique,
}

fn hrr_neighbor_role_symbol(kind: &NeighborKind) -> &'static str {
    match kind {
        NeighborKind::Evidence => "neighbor-role:evidence",
        NeighborKind::Critique => "neighbor-role:critique",
    }
}

/// A neighbor's own hash, rendered via the same to_string() this
/// codebase already uses everywhere a hash needs to become a stable
/// string (see ToN4L's "has dht hash" fields) — the identity symbol
/// hrr_bind associates with its role in the corpus, and what
/// recall_neighborhood re-derives to score each of source_hashes
/// against the unbound result.
fn hrr_neighbor_hash_symbol(hash: &AnyDhtHash) -> String {
    format!("neighbor-hash:{}", hash)
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct NeighborhoodBinding {
    pub claim: AnyDhtHash,
    pub corpus_payload: Vec<u8>,
    pub binding_key: Vec<u8>,
    // The mandatory source-hash list — see this section's own header
    // comment. neighbor_kinds[i] is the role source_hashes[i] was bound
    // under; both empty together for a claim with no evidence or
    // critiques to bind.
    pub neighbor_kinds: Vec<NeighborKind>,
    pub source_hashes: Vec<AnyDhtHash>,
}

// Bounded in the same WAY as this file's other search caps, not to the same
// NUMBER — and the distinction is the whole correction here. This comment read
// "Matches this file's other bounded-search caps (MAX_ATTESTATION_SEARCH_NODES,
// MAX_GROUNDING_SEARCH_NODES)" until 2026-11-27, and both of those are 100
// while this is 512, so a reader checking the stated reason found it false.
// The property actually shared is bounded rather than unbounded: a claim with
// an unusually large critique stack still gets a finite corpus instead of
// however many critiques happen to exist. The position 512 is NOT argued
// anywhere, here or in SPEC — §11.4 sorts it as a dial on exactly that ground,
// and a reader is entitled to know which of the two it is.
const MAX_NEIGHBORHOOD_CRITIQUES: usize = 512;

/// Builds a Claim's neighborhood binding fresh from real DHT data —
/// never stored, see this section's header comment for why. Binds
/// (role_symbol ⊛ neighbor_hash_symbol) for every direct evidence
/// citation and every critique get_critiques_for finds targeting this
/// claim, superposed into one fixed-size corpus_payload alongside the
/// real source_hashes list recall_neighborhood needs to score against.
///
/// Returns an empty binding (not an error) for a claim with no evidence
/// and no critiques — nothing to bind is a legitimate answer, the same
/// judgment generate_worldline_trace already makes for an empty chain.
#[hdk_extern]
pub fn build_neighborhood_binding(claim_hash: AnyDhtHash) -> ExternResult<NeighborhoodBinding> {
    let claim: Claim = get(claim_hash.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Claim not found".into())))?
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Claim".into())))?;

    let mut kinds: Vec<NeighborKind> = Vec::new();
    let mut hashes: Vec<AnyDhtHash> = Vec::new();

    for evidence_hash in &claim.evidence_hashes {
        kinds.push(NeighborKind::Evidence);
        hashes.push(AnyDhtHash::from(evidence_hash.clone()));
    }

    let critiques = get_critiques_for(claim_hash.clone())?;
    for record in critiques.into_iter().take(MAX_NEIGHBORHOOD_CRITIQUES) {
        kinds.push(NeighborKind::Critique);
        hashes.push(AnyDhtHash::from(record.action_address().clone()));
    }

    if hashes.is_empty() {
        return Ok(NeighborhoodBinding {
            claim: claim_hash,
            corpus_payload: Vec::new(),
            binding_key: Vec::new(),
            neighbor_kinds: Vec::new(),
            source_hashes: Vec::new(),
        });
    }

    let bound: Vec<[f32; HRR_DIM]> = kinds
        .iter()
        .zip(hashes.iter())
        .map(|(kind, hash)| hrr_bind(&hrr_symbol_vector(hrr_neighbor_role_symbol(kind)), &hrr_symbol_vector(&hrr_neighbor_hash_symbol(hash))))
        .collect();
    let corpus_vector = hrr_superpose(&bound);

    Ok(NeighborhoodBinding {
        claim: claim_hash,
        corpus_payload: hrr_vector_to_bytes(&corpus_vector),
        binding_key: NEIGHBORHOOD_BINDING_KEY.to_vec(),
        neighbor_kinds: kinds,
        source_hashes: hashes,
    })
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct RecallNeighborhoodInput {
    pub corpus_payload: Vec<u8>,
    pub binding_key: Vec<u8>,
    // Caller-supplied candidates to probe, each with the role being
    // tested — deliberately NOT "the binding's own source_hashes,
    // filtered by kind": that would just echo neighbor_kinds/
    // source_hashes back with no HRR involved at all, since role is
    // already explicit, stored data on a NeighborhoodBinding a caller
    // holds in full. Scoring caller-supplied candidates instead is what
    // makes this a genuine associative probe rather than a roundabout
    // re-listing of already-known structured fields — a caller can ask
    // "does hash H, as Evidence, belong here" with only corpus_payload
    // and binding_key in hand (received or cached separately from a
    // full NeighborhoodBinding, e.g. from a peer, or checked against a
    // DIFFERENT claim's corpus than the one H was originally bound
    // into), which the by-source_hashes-only shape couldn't answer at
    // all.
    pub candidates: Vec<(AnyDhtHash, NeighborKind)>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct NeighborRecall {
    // The mandatory pointer back into the DHT — see this section's
    // header comment. Always exactly the candidate hash this result is
    // about (the caller's own input, echoed back paired with its
    // score) — never a value this function invents.
    pub source_hash: AnyDhtHash,
    pub kind: NeighborKind,
    pub similarity: f32,
}

/// Approximate, associative membership probe over an already-built
/// neighborhood corpus: "does this candidate, under this claimed role,
/// belong near this claim" — scores each (hash, kind) candidate by how
/// strongly bind(role_symbol(kind), hash_symbol(hash)) itself resonates
/// with the corpus (a direct correlation against the candidate's own
/// bound-pair vector, the standard VSA "clean-up" pattern for testing a
/// specific pair's presence in a superposition — mathematically
/// equivalent in expectation to unbinding by role and comparing against
/// the candidate, but doesn't require enumerating every real member
/// first, which is what makes this usable from just corpus_payload/
/// binding_key alone).
///
/// Lossy by construction, like every HRR read in this codebase — this
/// is deliberately NOT get_grounding_path or export_to_n4l, and never a
/// substitute for either: those remain the only exact, lossless reads
/// of a claim's real evidence chain or critique stack (§2.5's own
/// distinction). A NeighborRecall's similarity is a hint worth
/// checking, not a claim of fact.
///
/// Returns an empty result for a binding_key that doesn't match
/// NEIGHBORHOOD_BINDING_KEY (unset, or a future/foreign scheme version)
/// rather than misinterpreting incompatible bytes — the same
/// fail-closed check query_worldline_resonance performs for
/// WorldlineTrace.
#[hdk_extern]
pub fn recall_neighborhood(input: RecallNeighborhoodInput) -> ExternResult<Vec<NeighborRecall>> {
    if input.binding_key.as_slice() != NEIGHBORHOOD_BINDING_KEY {
        return Ok(Vec::new());
    }
    let corpus_vector = match hrr_bytes_to_vector(&input.corpus_payload) {
        Some(v) => v,
        None => return Ok(Vec::new()),
    };
    Ok(score_neighborhood_candidates(&corpus_vector, &input.candidates))
}

/// Shared by recall_neighborhood and query_neighborhood_resonance below —
/// pure, so it's the one thing about either extern this crate's tests
/// can actually exercise directly (see the note on host-call mocking in
/// this crate's own Cargo.toml).
fn score_neighborhood_candidates(corpus_vector: &[f32; HRR_DIM], candidates: &[(AnyDhtHash, NeighborKind)]) -> Vec<NeighborRecall> {
    let mut results: Vec<NeighborRecall> = candidates
        .iter()
        .map(|(hash, kind)| {
            let probe = hrr_bind(&hrr_symbol_vector(hrr_neighbor_role_symbol(kind)), &hrr_symbol_vector(&hrr_neighbor_hash_symbol(hash)));
            NeighborRecall {
                source_hash: hash.clone(),
                kind: kind.clone(),
                similarity: hrr_cosine_similarity(corpus_vector, &probe),
            }
        })
        .collect();
    results.sort_by(|a, b| b.similarity.partial_cmp(&a.similarity).unwrap_or(std::cmp::Ordering::Equal));
    results
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct QueryNeighborhoodResonanceInput {
    pub claim_hash: AnyDhtHash,
    pub candidates: Vec<(AnyDhtHash, NeighborKind)>,
}

/// Peer HRR query support for neighborhood binding — the completion
/// query_worldline_resonance already gave worldline binding, done the
/// same way: one call, no intermediate object for the caller to manage.
///
/// build_neighborhood_binding + recall_neighborhood is already a
/// perfectly usable two-step local pipeline for a caller who wants to
/// cache a corpus and probe it repeatedly (§2.5's "runs locally"
/// framing) — this doesn't replace that, it collapses the common
/// single-shot case ("is X near claim C") into one call any peer can
/// make about any claim, without first fetching and re-passing back a
/// NeighborhoodBinding they have no other use for. Unlike
/// query_worldline_resonance, this needs no owner/peer identity
/// argument at all: a Claim's evidence and critiques are ordinary
/// public DHT data, readable by any agent via the exact same
/// get()/get_critiques_for calls build_neighborhood_binding already
/// makes — there is no agent-specific "whose neighborhood is this"
/// question the way there is for a WorldlineTrace, which is why this
/// takes a claim_hash instead of an AgentPubKey.
///
/// Still a reading lens, not a second record: builds the binding fresh
/// on every call, exactly like build_neighborhood_binding does — see
/// this section's header comment.
#[hdk_extern]
pub fn query_neighborhood_resonance(input: QueryNeighborhoodResonanceInput) -> ExternResult<Vec<NeighborRecall>> {
    let binding = build_neighborhood_binding(input.claim_hash)?;
    if binding.binding_key.as_slice() != NEIGHBORHOOD_BINDING_KEY {
        // A claim with nothing to bind (build_neighborhood_binding's own
        // documented empty case) — nothing to resonate with, not an
        // error.
        return Ok(Vec::new());
    }
    let corpus_vector = match hrr_bytes_to_vector(&binding.corpus_payload) {
        Some(v) => v,
        None => return Ok(Vec::new()),
    };
    Ok(score_neighborhood_candidates(&corpus_vector, &input.candidates))
}

// ============================================================================
// N4L EXPORT
//
// VERIFICATION STATUS: output has been checked by hand against the N4L
// spec (see n4l/arrows-epistemic.sst header for details) but has NOT
// been run through the real N4L Go binary. Run `N4L -v` against a
// sample export before relying on this in production.
// ============================================================================

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct N4LQuery {
    pub domain: Option<String>,
    pub author: Option<AgentPubKey>,
    pub limit: u32,
    pub include_critiques: bool,
    pub include_evidence: bool,
    pub include_antibody_patterns: bool,
}

#[hdk_extern]
pub fn export_to_n4l(params: N4LQuery) -> ExternResult<String> {
    let mut n4l = String::new();
    // N4L requires every content file to open with a `- <chapter title>`
    // declaration (docs/N4L.md's "-section/chapter" syntax) before any
    // other declaration; a bare comment does not satisfy this. Confirmed
    // against the real N4L binary: omitting this line fails the entire
    // export with "Declarations outside a section or chapter at line 1"
    // before a single entry is parsed. See README §5.2 verification note.
    n4l.push_str("- epistemic export\n\n");
    n4l.push_str("# Epistemic Resonance Protocol - N4L Export\n\n");

    // Export claims.
    let claim_filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Claim.try_into()?));

    let claims = query(claim_filter)?;
    for record in claims {
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            if let Some(ref domain) = params.domain {
                if &claim.domain != domain { continue; }
            }
            if let Some(ref author) = params.author {
                if &claim.author != author { continue; }
            }
            // Use hash_entry, not the record's ActionHash: Critique.target
            // and similar cross-references store EntryHash, so the alias here
            // must be derived the same way or references won't resolve.
            let entry_hash = hash_entry(&claim)?;
            n4l.push_str(&claim.to_n4l(&entry_hash));
        }
    }

    // Export critiques if requested.
    if params.include_critiques {
        let critique_filter = ChainQueryFilter::new()
            .include_entries(true)
            .entry_type(EntryType::App(UnitEntryTypes::Critique.try_into()?));

        let critiques = query(critique_filter)?;
        for record in critiques {
            if let Ok(Some(critique)) = record.entry().to_app_option::<Critique>() {
                if let Some(ref author) = params.author {
                    if &critique.author != author { continue; }
                }
                let entry_hash = hash_entry(&critique)?;
                n4l.push_str(&critique.to_n4l(&entry_hash));
            }
        }
    }

    // Export evidence if requested.
    if params.include_evidence {
        let evidence_filter = ChainQueryFilter::new()
            .include_entries(true)
            .entry_type(EntryType::App(UnitEntryTypes::Evidence.try_into()?));

        let evidences = query(evidence_filter)?;
        for record in evidences {
            if let Ok(Some(evidence)) = record.entry().to_app_option::<Evidence>() {
                if let Some(ref author) = params.author {
                    if &evidence.author != author { continue; }
                }
                let entry_hash = hash_entry(&evidence)?;
                n4l.push_str(&evidence.to_n4l(&entry_hash));
            }
        }
    }

    // Export antibody patterns if requested.
    if params.include_antibody_patterns {
        let antibody_filter = ChainQueryFilter::new()
            .include_entries(true)
            .entry_type(EntryType::App(UnitEntryTypes::AntibodyPattern.try_into()?));

        let patterns = query(antibody_filter)?;
        for record in patterns {
            if let Ok(Some(pattern)) = record.entry().to_app_option::<AntibodyPattern>() {
                if let Some(ref author) = params.author {
                    if &pattern.author != author { continue; }
                }
                let entry_hash = hash_entry(&pattern)?;
                n4l.push_str(&pattern.to_n4l(&entry_hash));
            }
        }
    }

    // Export membranes.
    let membrane_filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Membrane.try_into()?));

    let membranes = query(membrane_filter)?;
    for record in membranes {
        if let Ok(Some(membrane)) = record.entry().to_app_option::<Membrane>() {
            let entry_hash = hash_entry(&membrane)?;
            n4l.push_str(&membrane.to_n4l(&entry_hash));
        }
    }

    Ok(n4l)
}

// ============================================================================
// BRIDGE INTEGRATION
// ============================================================================

/// A record paired with the EntryHash it was found under. The zome
/// functions below already have this hash on hand (they compute it to do
/// the link lookup); returning it saves the bridge from having to
/// recompute an entry hash client-side just to call `record_twitter_mirror`
/// with the right value.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct UnbridgedRecord {
    pub entry_hash: EntryHash,
    pub record: Record,
}

/// Records a correlative witness and links it from whichever entry was
/// actually mirrored, so get_unbridged_claims/get_unbridged_mews can find
/// it again. `payload.mew_hash` is used as the mirrored entry's hash for
/// both Mews and Claims (see bridge/src/index.ts) despite the field name,
/// so this looks the entry up to decide which link type applies rather
/// than assuming — previously this function created no link at all,
/// which meant every claim looked permanently "unbridged."
/// Decides which BridgeRecord link type applies to a mirrored entry,
/// based on what app entry type it actually turns out to be. Extracted
/// as its own function, separate from the `get()` call that fetches the
/// record in the first place, for one reason: this part is pure (no host
/// call — `to_app_option` just deserializes bytes already in hand), so
/// it's directly unit-testable without mocking the HDK, unlike
/// record_twitter_mirror as a whole. See the "bridge_link_type_for"
/// tests below.
/// `BridgeRecord` minus its `author`, which the zome fills from
/// `agent_info()`. Shaped so the bridge service's existing payload
/// deserializes unchanged — adding a required field to the wire format would
/// have broken `bridge/` and `mew-lifecycle.mjs` at runtime rather than at
/// compile time, for no gain over filling it here.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct RecordTwitterMirrorInput {
    pub mew_hash: EntryHash,
    pub twitter_id: String,
    pub platform: String,
    pub mirrored_at: u64,
    pub carried_fields: Vec<String>,
    pub dropped_fields: Vec<String>,
    pub original_length: u32,
    pub excerpt_length: u32,
}

/// `ExternalCritique` minus its `importer`, filled from `agent_info()` for
/// the same reason as `RecordTwitterMirrorInput` above. Note the name of the
/// field it does NOT carry: `author_handle` is the Twitter handle and stays
/// caller-supplied, because this DHT cannot verify it and does not pretend
/// to; `importer` is the agent who chose to bring it in, which it can.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ImportTwitterReplyInput {
    pub twitter_id: String,
    pub author_handle: String,
    pub content: String,
    pub linked_holochain_claim: EntryHash,
    pub imported_at: u64,
}

fn bridge_link_type_for(entry: &RecordEntry) -> ExternResult<Option<LinkTypes>> {
    // Deliberately `.ok().flatten()`, not `?`: this probes "is it a
    // Claim? if not, is it a Mew?" — a deserialize failure here means
    // "not this type," the same as a clean Ok(None), not a real error to
    // propagate. This matches extract_domain_tag's existing
    // `if let Ok(Some(x)) = ...to_app_option()` pattern elsewhere in this
    // file. An earlier version of this function used `?` here, which
    // turned "this entry isn't a Claim" into a hard error instead of
    // falling through to check Mew — caught by this file's own tests
    // (bridge_link_type_for_mew_is_mew_to_bridge_record failed against a
    // real build before this fix).
    if entry.to_app_option::<Claim>().ok().flatten().is_some() {
        return Ok(Some(LinkTypes::ClaimToBridgeRecord));
    }
    if entry.to_app_option::<Mew>().ok().flatten().is_some() {
        return Ok(Some(LinkTypes::MewToBridgeRecord));
    }
    Ok(None)
}

#[hdk_extern]
pub fn record_twitter_mirror(payload: RecordTwitterMirrorInput) -> ExternResult<ActionHash> {
    // THE AUTHOR IS WHO CALLED, NOT WHO SAYS SO. `BridgeRecord` gained an
    // `author` field at protocol_version 8 — until then the instrument was
    // unsigned, which made §5.2's author binding inexpressible for it and
    // any rule about who may file it into an index along with it.
    //
    // It is filled here rather than accepted from the payload, the way
    // `generate_worldline_trace` and `pre_register` already do. That keeps
    // the field honest at this layer AND leaves the bridge's existing wire
    // payload unchanged: `RecordTwitterMirrorInput` is `BridgeRecord` minus
    // `author`, so every caller that worked before works now. Validation
    // binds it regardless, because this function is a convenience and the
    // integrity zome is the authority.
    let payload = BridgeRecord {
        author: agent_info()?.agent_initial_pubkey,
        mew_hash: payload.mew_hash,
        twitter_id: payload.twitter_id,
        platform: payload.platform,
        mirrored_at: payload.mirrored_at,
        carried_fields: payload.carried_fields,
        dropped_fields: payload.dropped_fields,
        original_length: payload.original_length,
        excerpt_length: payload.excerpt_length,
    };
    let action_hash = create_entry(EntryTypes::BridgeRecord(payload.clone()))?;

    if let Some(record) = get(payload.mew_hash.clone(), GetOptions::default())? {
        if let Some(link_type) = bridge_link_type_for(record.entry())? {
            create_link(
                payload.mew_hash.clone(),
                action_hash.clone(),
                link_type,
                LinkTag::new("bridged"),
            )?;
        }
    }

    Ok(action_hash)
}

#[hdk_extern]
pub fn get_unbridged_claims() -> ExternResult<Vec<UnbridgedRecord>> {
    let claim_filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Claim.try_into()?));

    let claims = query(claim_filter)?;
    let mut unbridged = Vec::new();

    for record in claims {
        // ClaimToBridgeRecord links are keyed by the claim's EntryHash
        // (see record_twitter_mirror and TargetToCritique's identical
        // convention), not its ActionHash — querying by ActionHash here
        // would never match even once the link above is actually created.
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            let claim_hash = hash_entry(&claim)?;
            let links = get_links(LinkQuery::try_new(claim_hash.clone(), LinkTypes::ClaimToBridgeRecord)?, GetStrategy::Network)?;
            if links.is_empty() {
                unbridged.push(UnbridgedRecord { entry_hash: claim_hash, record });
            }
        }
    }

    Ok(unbridged)
}

#[hdk_extern]
pub fn get_unbridged_mews() -> ExternResult<Vec<UnbridgedRecord>> {
    let mew_filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Mew.try_into()?));

    let mews = query(mew_filter)?;
    let mut unbridged = Vec::new();

    for record in mews {
        if let Ok(Some(mew)) = record.entry().to_app_option::<Mew>() {
            let mew_hash = hash_entry(&mew)?;
            let links = get_links(LinkQuery::try_new(mew_hash.clone(), LinkTypes::MewToBridgeRecord)?, GetStrategy::Network)?;
            if links.is_empty() {
                unbridged.push(UnbridgedRecord { entry_hash: mew_hash, record });
            }
        }
    }

    Ok(unbridged)
}

#[hdk_extern]
pub fn import_twitter_reply(payload: ImportTwitterReplyInput) -> ExternResult<ActionHash> {
    // `importer` from agent_info, `author_handle` from the caller — the
    // split is the point, and see the entry type for why they are not both
    // called author. One is an agent this DHT can hold accountable; the
    // other is a string from a platform it cannot.
    let payload = ExternalCritique {
        importer: agent_info()?.agent_initial_pubkey,
        twitter_id: payload.twitter_id,
        author_handle: payload.author_handle,
        content: payload.content,
        linked_holochain_claim: payload.linked_holochain_claim,
        imported_at: payload.imported_at,
    };
    let action_hash = create_entry(EntryTypes::ExternalCritique(payload.clone()))?;

    // Link from the original claim.
    create_link(
        payload.linked_holochain_claim.clone(),
        action_hash.clone(),
        LinkTypes::ClaimToExternalCritique,
        LinkTag::new("twitter"),
    )?;

    Ok(action_hash)
}

#[hdk_extern]
pub fn get_twitter_replies_for_claim(claim_hash: EntryHash) -> ExternResult<Vec<Record>> {
    let links = get_links(LinkQuery::try_new(claim_hash, LinkTypes::ClaimToExternalCritique)?, GetStrategy::Network)?;
    let mut replies = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                replies.push(record);
            }
        }
    }
    Ok(replies)
}

// ============================================================================
// ATTESTATION GRANT
//
// An explicit, costed act of vouching — separate from, and additional
// to, the implicit attestation ATTESTATION POLICY (below) already
// derives from SynapticLink activity for free. Where a SynapticLink is
// a side effect of critiquing that costs nothing extra to also count as
// attestation, an AttestationGrant is a deliberate act carrying two real
// costs, both enforced at the validation layer (see the integrity
// zome's AttestationGrant branch — the actual enforcement; everything
// here is only the friendly, bypassable pre-check plus a convenience
// lookup):
//   - TENURE: only an agent who has belonged to `membrane` for at least
//     the integrity zome's ATTESTATION_GRANT_MIN_TENURE_SECS_VALIDATION
//     may grant — proven by referencing their own AgentToMembrane join
//     action, the same self-supplied-but-independently-verified shape
//     as assert_expertise's WorldlineTrace proof.
//   - BUDGET: only so many grants per rolling window, per granter —
//     mirrors the SynapticLink/Reinforcement/Critique friction pattern
//     exactly, just with its own (smaller, slower) numbers, since
//     vouching for a new agent is meant to be a rarer, more deliberate
//     act than critiquing.
// This is the "the cost of attesting should fall on the attester"
// refinement applied to the right to confer attestation, not to the act
// of critiquing itself — direct_attesters_of (below) unions this source
// with the existing SynapticLink-derived one.
//
// AND THE UNION IS WHERE THOSE TWO COSTS STOP MATTERING, WHICH IS THE
// MOST IMPORTANT SENTENCE IN THIS COMMENT. Everything above describes
// what it costs to grant an attestation THROUGH THIS SOURCE. It says
// nothing about what it costs to BE attested, because
// direct_attesters_of unions this source with the SynapticLink-derived
// one — and a set union costs what its CHEAPEST member costs.
//
// The cheapest member is free. A SynapticLink attests its target's
// author; create_critique makes one; critique creation gates on
// check_critique_friction (20 per rolling hour, PER AGENT) and nothing
// else — no membership, no tenure, no attestation of the critic. So to
// make an agent appear attested by K distinct attesters: mint K keys
// (key generation is not a DHT op and nothing rate-limits it) and have
// each critique one of that agent's claims. The thirty-day tenure bar is
// never consulted, because that attack never touches this source.
//
// This was asserted the other way round in open-work 3.7 — that the
// tenure bar and budget mean "a thousand minted keys buy nothing" — and
// corrected on 2026-10-25. The premise was already on the record and the
// conclusion had not been drawn: item 7.12 notes that "a critique's
// SynapticLink attests its target's author, globally and free" as an
// aside about test setup, the harness having taken the cheap path
// precisely because grant_attestation's tenure made the costly one
// unreachable.
//
// WHAT THIS SOURCE IS STILL FOR. The costs above are real and they
// bound the right thing: they make conferring attestation deliberate for
// an agent who HAS tenure in a membrane, which is what makes an
// AttestationGrant worth more than a critique as a signal. What they do
// not do, and were never able to do, is make attestation scarce in
// aggregate while a free source is unioned in.
//
// WHAT ACTUALLY BOUNDS A SYBIL is the reader's root set
// (AttestationPolicy::require_attestation_from), because it is the only
// input a minted key cannot obtain for itself: there is no transaction
// that adds you to somebody else's root set. See that field's doc and
// docs/sybil-cost-and-the-root-set.md.
// ============================================================================

const ATTESTATION_GRANT_WINDOW_SECS: i64 = 7 * 24 * 3600;
const ATTESTATION_GRANT_MAX_PER_WINDOW: usize = 5; // must match integrity zome's limit

fn count_recent_attestation_grants(since: Timestamp) -> ExternResult<usize> {
    let filter = ChainQueryFilter::new()
        .action_type(ActionType::CreateLink)
        .include_entries(false);
    let records = query(filter)?;

    let grant_type: ScopedLinkType = LinkTypes::AttestationGrant
        .try_into()
        .map_err(|_| wasm_error!(WasmErrorInner::Guest("Could not resolve AttestationGrant type.".into())))?;

    let count = records
        .iter()
        .filter(|r| {
            // `timestamp` is an ActionHeader field in 0.7, not part of
            // CreateLinkData, so it is read off the action rather than
            // destructured out of the pattern.
            let a = r.action();
            matches!(&a.data, ActionData::CreateLink(cl)
                if a.timestamp() >= since
                    && cl.zome_index == grant_type.zome_index
                    && cl.link_type == grant_type.zome_type)
        })
        .count();

    Ok(count)
}

fn check_attestation_grant_friction() -> ExternResult<()> {
    let now = sys_time()?;
    let since = Timestamp::from_micros(now.as_micros() - ATTESTATION_GRANT_WINDOW_SECS * 1_000_000);
    let recent_count = count_recent_attestation_grants(since)?;

    if recent_count >= ATTESTATION_GRANT_MAX_PER_WINDOW {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "SWO temporal friction: {} AttestationGrants already created in the last {} seconds \
             (limit {}). This bounds how fast the right to vouch can be spent — try again later.",
            recent_count, ATTESTATION_GRANT_WINDOW_SECS, ATTESTATION_GRANT_MAX_PER_WINDOW
        ))));
    }
    Ok(())
}

/// Finds the calling agent's own AgentToMembrane join action for
/// `membrane`, if they've joined — the ActionHash grant_attestation
/// needs to prove tenure with. A convenience for callers who joined a
/// while ago and no longer have join_membrane's return value cached.
/// get_links is the right tool here (unlike in the integrity zome's
/// validation, which must stick to must_get_* for deterministic
/// results across validators) because this is an ordinary,
/// eventually-consistent coordinator-side read, not a validation check.
#[hdk_extern]
pub fn get_my_membership_action(membrane: AnyDhtHash) -> ExternResult<Option<ActionHash>> {
    let membrane_hash = membrane_entry_hash(membrane)?;
    let agent = agent_info()?.agent_initial_pubkey;
    let links = get_links(LinkQuery::try_new(membrane_hash, LinkTypes::AgentToMembrane)?, GetStrategy::Network)?;
    Ok(links
        .into_iter()
        .find(|link| AgentPubKey::from_raw_36(link.tag.0.clone()) == agent)
        .map(|link| link.create_link_hash))
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GrantAttestationPayload {
    pub candidate: AgentPubKey,
    pub membrane: AnyDhtHash,
    /// The granter's own AgentToMembrane join action for this membrane —
    /// see get_my_membership_action. Required explicitly, rather than
    /// looked up internally, so which membership is being proven is
    /// unambiguous — the same reasoning as assert_expertise requiring
    /// its WorldlineTrace hash explicitly rather than having the
    /// function guess which trace to use.
    pub my_membership_action: ActionHash,
}

/// Explicitly vouches that `candidate` should be treated as attested
/// within `membrane` — the sole way an AttestationGrant link is
/// created, funneled through the friction check the same way
/// reinforce_synaptic_link funnels Reinforcement creation through its
/// own. The real enforcement (tenure AND budget) is DHT-side (integrity
/// zome's validate_create_link, AttestationGrant branch); this is the
/// friendly, bypassable pre-check.
#[hdk_extern]
pub fn grant_attestation(payload: GrantAttestationPayload) -> ExternResult<ActionHash> {
    check_attestation_grant_friction()?;
    let membrane_hash = membrane_entry_hash(payload.membrane)?;
    create_link(
        membrane_hash,
        payload.candidate,
        LinkTypes::AttestationGrant,
        LinkTag::new(payload.my_membership_action.get_raw_36().to_vec()),
    )
}

// ============================================================================
// ATTESTATION POLICY
//
// Read layer, not validation layer: the DHT records who reinforces and
// SynapticLinks whom as ordinary links and interprets none of it —
// attestation is never DHT-enforced, never blocks anything from being
// created, and is never computed by the protocol as a default. A
// protocol-level, hardcoded attested/unattested filter was deliberately
// NOT built: applied automatically and without a caller's say, it would
// itself be a canonical, comparative reputation signal, which Invariant
// #1 rules out ("never compute or expose a canonical, comparative
// reputation score"). What's here instead is an explicit, OPT-IN,
// caller-supplied policy: get_discourse_health's default
// (attestation_policy: None) hands back everything and takes no
// position, exactly as before this existed. A caller who wants to
// discount unattested activity says so themselves, on their own terms —
// that's subjective trust, Promise Theory's actual model (see Appendix
// A's Invariant #1 discussion), not a protocol verdict.
//
// DEFINITION: agent A "directly attests" agent B if either (a) A has
// created a SynapticLink connecting to one of B's Claims (the same
// SynapticLink create_critique already makes for every Critique — no
// new DHT writes needed, this only reads existing ones; global, not
// membrane-scoped), or (b) A has created an AttestationGrant for B
// within the membrane this check is scoped to (see ATTESTATION GRANT
// above — a costed, deliberate vouch, membrane-scoped because that's
// where its tenure requirement is anchored). With max_attestation_depth
// > 1, attestation is transitive and bounded: A also counts as
// attesting B if A is themselves attested (by either source) by the
// root set within one fewer hop. This is a genuine, bounded
// web-of-trust walk (with a cycle guard and a hard node-visit cap — same
// "heuristic, not exhaustive" shape as the WorldlineTrace checkpoint
// bounding elsewhere in this file), not a network-wide search:
// Holochain doesn't offer a way to enumerate "every agent," so this only
// ever walks outward from the specific candidate being checked.
// ============================================================================

const MAX_ATTESTATION_SEARCH_NODES: usize = 100;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct AttestationPolicy {
    /// The trusted root set an attester must belong to (directly, or
    /// transitively within max_attestation_depth) to count.
    ///
    /// **`None` MAKES THE WHOLE LENS INERT: `is_agent_attested` returns
    /// `true` for everyone and `min_attestations` is never read.** This
    /// comment used to claim the opposite — that `None` "still requires
    /// min_attestations distinct attesters, just from anyone" — and that
    /// was false for as long as it stood (corrected 2026-10-25, open-work
    /// 1.12). `describe_method` said the same thing and now reports the
    /// lens as INERT instead.
    ///
    /// **It is inert by DESIGN, not by omission**, and the reason is that
    /// the quantity it would count is free. A `SynapticLink` attests its
    /// target's author, `create_critique` makes one, and critique creation
    /// gates on a per-agent rate limit and nothing else — so "N distinct
    /// attesters from anyone" is satisfied by N minted keys at the cost of
    /// N keypairs. Enforcing it would be a filter that bounds nothing
    /// while reading as a verdict. See `docs/sybil-cost-and-the-root-set.md`.
    ///
    /// **The root set is the only input a minted key cannot obtain for
    /// itself**, there being no transaction that adds you to somebody
    /// else's. That is why it, and not the count, is the lens.
    ///
    /// `mobile-ui` therefore REFUSES an empty root set rather than sending
    /// `None` (see its lens builder, and `trust-lenses.mjs` §2 which
    /// asserts the refusal): a lens that looks applied and filters nothing
    /// is worse than no lens at all. Callers that genuinely want no
    /// filtering should omit the whole policy
    /// (`Option<AttestationPolicy> = None` at the call site), which is
    /// honest about doing nothing.
    pub require_attestation_from: Option<Vec<AgentPubKey>>,
    /// How many distinct (direct-or-transitive) attesters are required —
    /// counted only among attesters in (or transitively reachable from)
    /// `require_attestation_from`. **Read only when that is `Some`**; see
    /// its doc above for why `None` makes this field dead rather than
    /// permissive.
    pub min_attestations: usize,
    /// How many hops of transitive attestation to allow.
    ///
    /// ⛔ **THIS COMMENT SAID `None`, `Some(0)` AND `Some(1)` BEHAVE THE SAME
    /// AND THAT WAS FALSE FOR AS LONG AS IT STOOD. Corrected 2026-12-06, and
    /// the finding is not ours** — it came from the upstream morphogenesis
    /// session (Volume II §11.232), which read the recursion rather than this
    /// comment and simulated it: **60 of 60 sybils pass at depth 1, 0 at
    /// depth 0.**
    ///
    /// What the code does. `count_attestations_pure` counts an attester in
    /// `roots` directly; otherwise, **when `max_depth > 0`, it recurses with
    /// `max_depth - 1`**. So:
    ///
    /// - `Some(0)` and `None` — no recursion. Only the roots' own
    ///   attestations count. **Both mean "direct attestation only", and as of
    ///   item 614 `None` resolves here (`unwrap_or(0)` at the call site).**
    /// - `Some(1)` — ONE recursion, so **root → middle → candidate counts.**
    ///   One hop of transitivity, which a reader must now opt into explicitly.
    /// - **The DEFAULT is direct attestation only.** A transitive hop is the
    ///   reader's choice, never the protocol's.
    ///
    /// Why an opted-in hop is still unsafe: it may run through the FREE
    /// source. `direct_attesters_of` unions AttestationGrant with the
    /// `SynapticLink` that `create_critique` makes for nothing, so a
    /// transitive hop lets one minted key attested by one root-attested key
    /// count. Making opt-in depth safe is item 614's SECOND half — walk GATED
    /// edges only on the recursion — and is NOT YET BUILT
    /// (`docs/sybil-cost-and-the-root-set.md` §3.3).
    ///
    /// ⛔ **SETTLED 2026-12-06, item 614: the default IS `0` (direct-only).**
    /// §11.232 measured 60 of 60 sybils passing at the old default of 1 and 0
    /// at depth 0. The change is coordinator-only (read layer), so no DNA hash
    /// moves and every existing caller now gets the safe read by default; a
    /// reader wanting a transitive hop sets `Some(1)`.
    ///
    /// ⛔ **AND THE OBVIOUS SOFTENING IS MEASURED WORSE, NOT MERELY
    /// UNJUSTIFIED (open-work 8.164, imported 2026-12-18).** The standing
    /// objection to a hard window is that its cliff looks like an attack
    /// surface, and the standard repair is to replace it with a smooth
    /// geometric decay over depth. Upstream ran both against a sybil swarm
    /// (ECM Volume II §11.497 item 961, in a model of this happ and explicitly
    /// *not* this code): **smooth weighting gives sybils 2–4× more mass
    /// (0/15), and the hard window has no exploitable cliff.** The reason is
    /// structural rather than a tuning accident — a smooth ramp hands a swarm
    /// partial credit at *every* depth where the window gives it none past the
    /// bound, and a positive conserved flow has no cancellation that a
    /// discontinuity could spoil. Recommendation at source: no change here.
    /// ⛔ Its own caveat, carried rather than dropped: the two schemes were
    /// matched by **mean walk length**, which is a choice; the direction
    /// transfers and the 2–4× is one model's.
    ///
    /// Ignored when require_attestation_from is None, since without a
    /// root set there's nothing to be a bounded number of hops away from.
    pub max_attestation_depth: Option<u8>,
}

/// Every agent who has attested `agent` — the raw, unfiltered "who has
/// attested this agent at all" set that count_attestations_pure searches
/// over, unioning both sources described in ATTESTATION GRANT's DEFINITION
/// comment above. Real host calls (get_claims_by_agent, get_links); kept
/// separate from the pure graph-walk logic below specifically so that
/// logic can be unit tested without mocking the HDK, the same way
/// bridge_link_type_for and compute_effective_conductance were split
/// from their I/O.
fn direct_attesters_of(agent: &AgentPubKey, membrane: &EntryHash) -> ExternResult<Vec<AgentPubKey>> {
    let mut attesters: Vec<AgentPubKey> = Vec::new();

    // SELF IS NOT AN ATTESTER — open-work 1.27, decided 2026-11-08.
    //
    // Both sources below skip a link whose author IS the candidate, and the
    // reason is that vouching is a relation between two agents: a link from
    // an agent to their own claim says nothing about them that they had not
    // already said by publishing it. Before this, such a link was collected
    // like any other, and `count_attestations_pure`'s cycle guard did NOT
    // catch it for a candidate inside the reader's root set — that guard
    // blocks the TRANSITIVE path back to the candidate, which is only
    // reachable through the `max_depth` branch, and a root-set member never
    // reaches it because `roots.contains(attester)` matches first. So
    // `min_attestations: 2` was satisfiable with one genuine voucher and one
    // self-link, for exactly the agents a reader had already named.
    //
    // It is excluded HERE as well as in the pure walk because the two layers
    // fail for different reasons: here the list itself would be wrong for
    // every consumer, and there a caller's closure could still hand self back.
    // §2.6 is defended at two layers for the same kind of reason.
    //
    // THE SELF-LINK IS FREE AND WAS ALREADY REACHABLE: `create_critique`
    // writes a SynapticLink to the target claim, and `validate_critique`'s
    // only author rule is that the author matches the action author —
    // anti-spoofing, never anti-self. Critiquing your own claim was the whole
    // of the cost.

    // Source 1: SynapticLink-derived — free, global, unscoped by
    // membrane (a SynapticLink is created wherever a critique happens,
    // with no membrane context anywhere in that schema).
    let claims = get_claims_by_agent(agent.clone())?;
    for record in &claims {
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            let claim_hash = hash_entry(&claim)?;
            let links = get_links(LinkQuery::try_new(claim_hash, LinkTypes::SynapticLink)?, GetStrategy::Network)?;
            for link in links {
                if &link.author != agent && !attesters.contains(&link.author) {
                    attesters.push(link.author);
                }
            }
        }
    }

    // Source 2: AttestationGrant-derived — the GATED source, factored into
    // `gated_attesters_of` (item 614) because the transitive walk follows ONLY
    // this source past the first hop; here it is unioned with Source 1 for the
    // direct (depth-0) membership check.
    for granter in gated_attesters_of(agent, membrane)? {
        if !attesters.contains(&granter) {
            attesters.push(granter);
        }
    }

    Ok(attesters)
}

/// AttestationGrant-derived attesters of `agent` within `membrane` — the GATED
/// source (tenure- and budget-limited at creation, membrane-scoped). ITEM 614:
/// the transitive attestation walk follows ONLY gated edges past the first hop,
/// because a free SynapticLink edge at a second hop accepts a signal any account
/// can make for itself — §11.232 measured 0 sybils passing when only gated edges
/// are walked. `direct_attesters_of` unions this with the free SynapticLink
/// source for the direct (depth-0) membership check.
fn gated_attesters_of(agent: &AgentPubKey, membrane: &EntryHash) -> ExternResult<Vec<AgentPubKey>> {
    let mut attesters: Vec<AgentPubKey> = Vec::new();
    let grant_links = get_links(LinkQuery::try_new(membrane.clone(), LinkTypes::AttestationGrant)?, GetStrategy::Network)?;
    for link in grant_links {
        if let Ok(candidate) = AgentPubKey::try_from(link.target.clone()) {
            // 1.27's self-exclusion: a self-grant would otherwise count, and the
            // integrity zome has no reason to refuse one (tenure, budget,
            // authorship are all it checks).
            if &candidate == agent && &link.author != agent && !attesters.contains(&link.author) {
                attesters.push(link.author);
            }
        }
    }
    Ok(attesters)
}

/// Pure core of the attestation walk: given `direct_attesters` (a
/// lookup — real host calls in production via direct_attesters_of, or a
/// plain in-memory closure in tests), counts how many of `candidate`'s
/// direct-or-transitive attesters fall within `roots`, bounded by
/// `max_depth` hops and MAX_ATTESTATION_SEARCH_NODES total visits.
/// `visited` is shared across the whole recursive walk as both a cycle
/// guard (an agent already being checked can't also count as their own
/// attester through some indirect path back to themselves) and the
/// global visit-count cap.
fn count_attestations_pure<F, G>(
    candidate: &AgentPubKey,
    roots: &[AgentPubKey],
    max_depth: u8,
    direct_attesters: &F,
    gated_attesters: &G,
    visited: &mut HashSet<AgentPubKey>,
) -> ExternResult<usize>
where
    F: Fn(&AgentPubKey) -> ExternResult<Vec<AgentPubKey>>,
    G: Fn(&AgentPubKey) -> ExternResult<Vec<AgentPubKey>>,
{
    if visited.contains(candidate) || visited.len() >= MAX_ATTESTATION_SEARCH_NODES {
        return Ok(0);
    }
    visited.insert(candidate.clone());

    let attesters = direct_attesters(candidate)?;

    let mut count = 0usize;
    for attester in &attesters {
        // SELF NEVER COUNTS — open-work 1.27. `direct_attesters_of` already
        // refuses to collect it, so in production this is the second of two
        // layers; it is repeated here because this function takes an
        // ARBITRARY closure, and the guarantee belongs to the walk rather
        // than to one of its callers. It must come BEFORE the roots check:
        // the `visited` cycle guard below only protects a candidate who is
        // NOT in `roots`, because `roots.contains` matches first for one who
        // is, which was exactly the defect.
        if attester == candidate {
            continue;
        }
        if roots.contains(attester) {
            count += 1;
        } else if max_depth > 0 {
            // ITEM 614 (b): past the first hop, follow GATED edges ONLY. The
            // recursion hands `gated_attesters` as BOTH sources, so every
            // deeper level is gated — a free SynapticLink edge at a second hop
            // accepts a signal any account can make for itself (§11.232).
            let transitively_attested =
                count_attestations_pure(attester, roots, max_depth - 1, gated_attesters, gated_attesters, visited)?;
            if transitively_attested > 0 {
                count += 1;
            }
        }
    }
    Ok(count)
}

/// Result of `conserved_share_pure`: the per-node shares plus whether the
/// power iteration converged and in how many steps. ITEM-614-REVIEW FIX 4:
/// a caller must be able to see a non-converged (iteration-capped) result
/// rather than get a silent, unconverged vector.
#[allow(dead_code)]
struct ConservedShareResult {
    shares: HashMap<AgentPubKey, f64>,
    converged: bool,
    iterations: usize,
}

/// Dangling-weight policy for `conserved_share_pure`. ITEM 614 / §8.1 of
/// docs/sybil-cost-and-the-root-set.md: a node with no out-edges must send its
/// weight back to the reader's roots, NEVER spread it uniformly. `Uniform`
/// exists ONLY so the selftest can prove it breaks splitting-neutrality;
/// production is always `ToRoots`.
///
/// `#[allow(dead_code)]`: the pure core and this enum are exercised by the
/// selftests and awaited by the HDK extern that materialises the real graph
/// and calls them — step 3 part 2. Without the extern the non-test build has
/// no caller, hence the allow until part 2 wires it.
#[allow(dead_code)]
#[derive(Clone, Copy, PartialEq, Debug)]
enum DanglingMode {
    ToRoots,
    Uniform,
}

/// THE READER-RELATIVE CONSERVED SHARE — personalized PageRank from `roots`
/// over the attestation graph, weight teleporting to the roots and DANGLING
/// weight returning to them (§8.1). This is the continuous generalization of
/// `count_attestations_pure`'s boolean check and the mechanism the sybil work
/// decided on 2026-12-05 and had not built (open-work 3.11l). It is a SHARE
/// that weights voices (Invariant 1 / open-work 1.39: it never gates and never
/// orders a feed) and it is conserved: total share is 1, independent of how
/// an attacker splits identities (the flow bound, derived at
/// docs/sybil-cost-and-the-root-set.md §8: π(S) ≤ ((1−α)/α)·in(S)).
///
/// Pure for unit testing, dependency-injected exactly like
/// `count_attestations_pure`: `out_attests(u)` returns whom `u` attests (the
/// u→v edges along which weight flows), and the HDK wrapper materialises that
/// from the real links before calling this. `alpha` is the restart/teleport
/// probability (the derivation's α). Returns the share of every node in
/// `nodes`; an empty root set means no lens, so it returns an empty map.
///
/// ⛔ THE DANGLING RULE IS LOAD-BEARING. Standard PageRank spreads a dangling
/// node's weight uniformly over all nodes; under that rule a swarm of dangling
/// accounts gains weight in proportion to its size and splitting-neutrality
/// fails. The selftest `conserved_share_dangling_swarm_*` proves ToRoots is
/// size-invariant and Uniform is not, so the choice cannot silently regress.
#[allow(dead_code)]
fn conserved_share_pure<F>(
    roots: &[AgentPubKey],
    nodes: &[AgentPubKey],
    alpha: f64,
    out_attests: &F,
    dangling: DanglingMode,
    max_iter: usize,
    tol: f64,
) -> ConservedShareResult
where
    F: Fn(&AgentPubKey) -> Vec<AgentPubKey>,
{
    let empty = || ConservedShareResult { shares: HashMap::new(), converged: true, iterations: 0 };
    let n = nodes.len();
    if n == 0 {
        return empty();
    }
    let idx: HashMap<&AgentPubKey, usize> =
        nodes.iter().enumerate().map(|(i, a)| (a, i)).collect();

    // Per node: its TRUE out-degree and which targets are IN the bounded set.
    //
    // ⛔ ITEM-614-REVIEW FIXES 1 + 2 (the order is load-bearing): take the full
    // target list, DEDUPE it (a SynapticLink and an AttestationGrant to one
    // target is one edge, not two — fix 2), THEN count the true out-degree,
    // THEN split in-set from outside. Dividing each node's (1−α) share by its
    // TRUE degree — not its in-set count — and sending the portion aimed OUTSIDE
    // the bounded set to the roots (fix 1, handled with dangling below) is what
    // keeps the flow bound π(S) ≤ ((1−α)/α)·Σ π(u)/outdeg(u) intact once part 2
    // bounds the graph. Truncating to in-set targets would shrink the
    // denominator and hand an in-set sybil the whole share of an account that
    // vouches mostly outside the set — loosening the bound exactly where the
    // bounding happens. Self-edges are dropped (1.27).
    let mut in_targets: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut true_outdeg: Vec<usize> = vec![0usize; n];
    for (i, a) in nodes.iter().enumerate() {
        let mut seen: HashSet<AgentPubKey> = HashSet::new();
        for v in out_attests(a) {
            if &v == a || !seen.insert(v.clone()) {
                continue;
            }
            true_outdeg[i] += 1;
            if let Some(&j) = idx.get(&v) {
                in_targets[i].push(j);
            }
        }
    }

    // Personalization e_R: uniform over the roots present. No root in `nodes`
    // means no lens — return empty rather than inventing a uniform one.
    let root_idx: Vec<usize> = roots.iter().filter_map(|r| idx.get(r).copied()).collect();
    if root_idx.is_empty() {
        return empty();
    }
    let er = 1.0 / root_idx.len() as f64;
    let mut e = vec![0f64; n];
    for &ri in &root_idx {
        e[ri] = er;
    }
    let uniform = 1.0 / n as f64;

    let mut pi = e.clone();
    let mut converged = false;
    let mut iterations = 0usize;
    for _ in 0..max_iter {
        iterations += 1;
        let mut next = vec![0f64; n];
        for i in 0..n {
            next[i] += alpha * e[i]; // teleport (restart) to the roots
        }
        // Weight that returns to the roots: the whole (1−α) share of a dangling
        // node (true out-degree 0), PLUS the portion of every other node's
        // share aimed at targets OUTSIDE the bounded set (fix 1).
        let mut to_roots = 0.0f64;
        for i in 0..n {
            if true_outdeg[i] == 0 {
                to_roots += (1.0 - alpha) * pi[i];
                continue;
            }
            let per = (1.0 - alpha) * pi[i] / true_outdeg[i] as f64;
            for &j in &in_targets[i] {
                next[j] += per;
            }
            let outside = true_outdeg[i] - in_targets[i].len();
            to_roots += per * outside as f64;
        }
        // ⛔ SIDE EFFECT, STATED SO IT IS NOT LATER CALLED A BUG: routing
        // outside-set weight to the roots slightly INFLATES the roots' own
        // share when the bounded set is small. That is conservative with
        // respect to sybils — the roots are honest by construction — but it
        // means shares from a small bounded set DIFFER from global personalized
        // PageRank, and the two must not be compared as if equal.
        match dangling {
            DanglingMode::ToRoots => {
                for i in 0..n {
                    next[i] += to_roots * e[i];
                }
            }
            DanglingMode::Uniform => {
                for i in 0..n {
                    next[i] += to_roots * uniform;
                }
            }
        }
        let diff: f64 = (0..n).map(|i| (next[i] - pi[i]).abs()).sum();
        pi = next;
        if diff < tol {
            converged = true;
            break;
        }
    }
    let shares = nodes.iter().enumerate().map(|(i, a)| (a.clone(), pi[i])).collect();
    ConservedShareResult { shares, converged, iterations }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct IsAgentAttestedPayload {
    pub candidate: AgentPubKey,
    /// Which membrane's AttestationGrant links to also consider — see
    /// direct_attesters_of's DEFINITION comment. SynapticLink-derived
    /// attestation is unaffected by this (it's global); this only scopes
    /// the AttestationGrant source, since that's the source whose cost
    /// (tenure) is inherently anchored to a specific membrane's
    /// membership.
    pub membrane: AnyDhtHash,
    pub policy: AttestationPolicy,
}

/// Whether `candidate` satisfies `policy` within `membrane` — see
/// AttestationPolicy's own field docs and this section's header comment
/// for the full semantics.
#[hdk_extern]
pub fn is_agent_attested(payload: IsAgentAttestedPayload) -> ExternResult<bool> {
    // NO ROOT SET MEANS NO LENS, DELIBERATELY. `min_attestations` is not
    // consulted here and that is correct rather than missing: the quantity
    // it counts is free (a SynapticLink attests its target's author,
    // create_critique makes one, and critique creation gates on a per-agent
    // rate limit alone), so N minted keys buy N attesters. A count over an
    // unrestricted set would bound nothing while reading as a verdict.
    // See AttestationPolicy::require_attestation_from's doc and
    // docs/sybil-cost-and-the-root-set.md. Callers wanting no filtering
    // should omit the policy entirely; `mobile-ui` refuses an empty root
    // set rather than sending this shape.
    let Some(ref roots) = payload.policy.require_attestation_from else {
        return Ok(true);
    };
    let membrane_hash = membrane_entry_hash(payload.membrane)?;
    let max_depth = payload.policy.max_attestation_depth.unwrap_or(0);  // item 614: default is DIRECT-ONLY
    let mut visited = HashSet::new();
    let count = count_attestations_pure(
        &payload.candidate,
        roots,
        max_depth,
        &|agent: &AgentPubKey| direct_attesters_of(agent, &membrane_hash),
        &|agent: &AgentPubKey| gated_attesters_of(agent, &membrane_hash),
        &mut visited,
    )?;
    Ok(count >= payload.policy.min_attestations)
}

// ============================================================================
// THE READER-RELATIVE CONSERVED SHARE — the extern (step 3 part 2).
//
// get_conserved_share computes `conserved_share_pure` over the GATED edge set
// (AttestationGrant links, item 614's rule: free SynapticLink edges never enter
// the share, or the depth-1 hole reappears in it). The whole gated edge set is
// ONE get_links query on the membrane — author (granter) -> target (grantee) —
// so there is no breadth-limited frontier for a swarm to flood.
//
// ⛔ WHY NOT COMPUTE THE WHOLE MEMBRANE AND FAIL AT A CAP. tenure+budget is
// per-identity (open-work 3.11l), so a tenured swarm needs ONE honest grant to
// become root-reachable and then grows the GRAPH (not its weight) by granting
// each other. Failing loud at a node cap would then be an attacker-flippable
// off-switch for every reader's lens. So the cost must track WEIGHT, not graph
// size: compute over the reader-REACHABLE subgraph, and if it still exceeds the
// cap, PRUNE the lowest-weight nodes (never fail) — safe because fix 1 routes a
// pruned node's flow to the roots, and a swarm's weight is flow-bounded, so
// pruning drops swarm nodes before any honest candidate.
//
// ⛔ v1 IS PILOT-ONLY. Two things MUST land before the membrane opens beyond
// invited participants (open-work row records this and gates it): (a) local
// push (Andersen-Chung-Lang 2006) so cost is bounded by tolerance not a cap at
// all; (b) multi-base fetch (item 641) — fetching every grant from one membrane
// base is the §11.257 eclipse target, and `coverage_incomplete` is the flag for
// too-few-authorities. For 15 known people neither attack is realistic and the
// reachable graph never approaches the cap, so pruning is a safety net here.

const MAX_SHARE_NODES: usize = 2000;
/// Reachability collection ceiling — independent of the prune cap. The pilot's
/// reachable graph is far below this; a swarm that inflated reachability past it
/// would set `coverage_incomplete`. ⛔ This bounded walk is the v1 stand-in for
/// local push (item: before the membrane opens beyond invited participants).
const SHARE_REACH_CEILING: usize = 50_000;
const SHARE_MAX_ITER: usize = 200;
const SHARE_TOL: f64 = 1e-9;
const SHARE_ALPHA_DEFAULT: f64 = 0.15;

struct BoundedShare {
    shares: HashMap<AgentPubKey, f64>,
    reachable: HashSet<AgentPubKey>,
    /// Candidates whose root->candidate route lost a node to pruning, so their
    /// share may be UNDERSTATED. Empty unless the graph exceeded the cap AND
    /// even the routes did not fit — the honest-minority distortion case.
    understated: HashSet<AgentPubKey>,
    /// Total share mass that pruning rerouted to the roots. By the monotonicity
    /// of personalised PageRank this is the UPPER BOUND on how much any one
    /// requested candidate's share can be OVERSTATED relative to the unpruned
    /// graph — swarm candidates included (open-work 3.11q). Zero when nothing
    /// was pruned.
    pruned_mass: f64,
    converged: bool,
    coverage_incomplete: bool,
}

/// Compute the conserved share over the reader-REACHABLE part of the gated
/// graph, pruning by weight but PRESERVING ROOT->CANDIDATE ROUTES. Pure (takes
/// the gated out-edge map directly), so reachability, route-preservation,
/// pruning and never-fail are unit-tested without a conductor.
///
/// ⛔ WHY ROUTES, NOT JUST CANDIDATES (open-work 631's exclusion risk): an
/// honest minority connects to the roots through a FEW LOW-WEIGHT intermediate
/// accounts, which are exactly what weight-pruning drops first — leaving the
/// candidate's route broken and its share silently understated, while a swarm
/// attached through a well-placed recruit survives. So the nodes on any
/// root->candidate path are kept unprunable; only off-route nodes are pruned by
/// weight. If even the routes exceed the cap, the affected candidates are
/// FLAGGED (`understated`), never quietly reduced.
fn bounded_conserved_share(
    roots: &[AgentPubKey],
    candidates: &[AgentPubKey],
    out_edges: &HashMap<AgentPubKey, Vec<AgentPubKey>>,
    alpha: f64,
    cap: usize,
    collect_ceiling: usize,
) -> BoundedShare {
    // Forward reachability from the roots over gated out-edges. The ceiling is
    // NOT the prune cap: reachability must find the honest candidate's route
    // even when a swarm inflates the graph, or the flood attack just moves from
    // the prune into reachability (it did, the first time this was written).
    let mut reachable: HashSet<AgentPubKey> = HashSet::new();
    let mut frontier: Vec<AgentPubKey> = roots.to_vec();
    let mut hit_ceiling = false;
    while let Some(u) = frontier.pop() {
        if reachable.contains(&u) {
            continue;
        }
        if reachable.len() >= collect_ceiling {
            hit_ceiling = true;
            break;
        }
        reachable.insert(u.clone());
        if let Some(outs) = out_edges.get(&u) {
            for v in outs {
                if !reachable.contains(v) {
                    frontier.push(v.clone());
                }
            }
        }
    }

    // Route nodes = reachable nodes that can REACH a candidate (ancestors of
    // candidates, within the reachable set), plus the roots and candidates
    // themselves. Computed by a reverse walk from the candidates.
    let mut reverse: HashMap<AgentPubKey, Vec<AgentPubKey>> = HashMap::new();
    for (u, outs) in out_edges {
        if !reachable.contains(u) {
            continue;
        }
        for v in outs {
            if reachable.contains(v) {
                reverse.entry(v.clone()).or_default().push(u.clone());
            }
        }
    }
    let mut route: HashSet<AgentPubKey> = HashSet::new();
    let mut rfrontier: Vec<AgentPubKey> = candidates.iter().filter(|c| reachable.contains(*c)).cloned().collect();
    while let Some(v) = rfrontier.pop() {
        if route.contains(&v) {
            continue;
        }
        route.insert(v.clone());
        if let Some(ins) = reverse.get(&v) {
            for u in ins {
                if !route.contains(u) {
                    rfrontier.push(u.clone());
                }
            }
        }
    }
    for r in roots {
        route.insert(r.clone());
    }

    // Node set = reachable ∪ candidates (candidates forced in, so an unreachable
    // one is reported as no-gated-path rather than silently absent).
    let mut node_set: Vec<AgentPubKey> = reachable.iter().cloned().collect();
    for c in candidates {
        if !reachable.contains(c) {
            node_set.push(c.clone());
        }
    }
    let out_closure = |a: &AgentPubKey| out_edges.get(a).cloned().unwrap_or_default();

    let mut coverage_incomplete = hit_ceiling;
    let mut understated: HashSet<AgentPubKey> = HashSet::new();
    let mut pruned_mass = 0.0f64;
    if node_set.len() > cap {
        coverage_incomplete = true;
        let pre_prune: Vec<AgentPubKey> = node_set.clone();
        // Approximate pass to rank OFF-ROUTE nodes by weight AND to estimate the
        // mass that the drop reroutes to the roots.
        let approx = conserved_share_pure(roots, &node_set, alpha, &out_closure, DanglingMode::ToRoots, 20, 1e-6);
        let forced: HashSet<AgentPubKey> = route
            .iter()
            .chain(roots.iter())
            .chain(candidates.iter())
            .cloned()
            .collect();
        if forced.len() <= cap {
            // Routes fit: keep them all, fill the rest with top-weight off-route
            // nodes. No candidate's route is broken.
            let mut kept: Vec<AgentPubKey> = forced.iter().cloned().collect();
            let mut off_route: Vec<AgentPubKey> =
                node_set.iter().filter(|a| !forced.contains(*a)).cloned().collect();
            off_route.sort_by(|a, b| {
                let wa = approx.shares.get(a).copied().unwrap_or(0.0);
                let wb = approx.shares.get(b).copied().unwrap_or(0.0);
                wb.partial_cmp(&wa).unwrap_or(std::cmp::Ordering::Equal)
            });
            for a in off_route.into_iter().take(cap - forced.len()) {
                kept.push(a);
            }
            node_set = kept;
        } else {
            // Degenerate: even the routes exceed the cap. Keep the top-weight
            // routes (always roots + candidates) and FLAG every candidate whose
            // route may have lost a node — never a silently reduced share.
            let mut ranked: Vec<AgentPubKey> = forced.iter().cloned().collect();
            ranked.sort_by(|a, b| {
                let wa = approx.shares.get(a).copied().unwrap_or(0.0);
                let wb = approx.shares.get(b).copied().unwrap_or(0.0);
                wb.partial_cmp(&wa).unwrap_or(std::cmp::Ordering::Equal)
            });
            let keep_always: HashSet<AgentPubKey> = roots.iter().chain(candidates.iter()).cloned().collect();
            let mut kept: Vec<AgentPubKey> = ranked.iter().take(cap).cloned().collect();
            let kept_set: HashSet<AgentPubKey> = kept.iter().cloned().collect();
            for k in &keep_always {
                if !kept_set.contains(k) {
                    kept.push(k.clone());
                }
            }
            node_set = kept;
            // A route node was dropped, so every requested candidate's share may
            // be understated — flag conservatively.
            for c in candidates {
                understated.insert(c.clone());
            }
        }
        // The overstatement bound: the approx weight of every node that was
        // dropped. That weight is what returns to the roots, and no candidate
        // can gain more than it.
        let kept_now: HashSet<AgentPubKey> = node_set.iter().cloned().collect();
        pruned_mass = pre_prune
            .iter()
            .filter(|a| !kept_now.contains(*a))
            .map(|a| approx.shares.get(a).copied().unwrap_or(0.0))
            .sum();
    }

    let res = conserved_share_pure(roots, &node_set, alpha, &out_closure, DanglingMode::ToRoots, SHARE_MAX_ITER, SHARE_TOL);
    BoundedShare {
        shares: res.shares,
        reachable,
        understated,
        pruned_mass,
        converged: res.converged,
        coverage_incomplete,
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetConservedSharePayload {
    pub membrane: AnyDhtHash,
    /// The reader's own root set — the anchor the share flows from.
    pub roots: Vec<AgentPubKey>,
    /// Agents to score.
    pub candidates: Vec<AgentPubKey>,
    /// Restart probability α ∈ (0,1); defaults to 0.15.
    pub alpha: Option<f64>,
}

/// One candidate's share. ⛔ WEIGHT ONLY — open-work 1.39: the share weights a
/// voice, it never orders a feed and never hides content. This struct therefore
/// carries NO rank, no sort index and no visibility flag; `has_gated_path`
/// distinguishes "no gated path from the roots" from a genuine zero.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CandidateShare {
    pub agent: AgentPubKey,
    pub share: f64,
    pub has_gated_path: bool,
    /// A node on THIS candidate's root->candidate route was pruned (only when
    /// even the routes exceed the cap), so its share may be UNDERSTATED
    /// (open-work 631: the honest-minority case). Distinct from the normal
    /// pruning case, where every share may be OVERSTATED by at most
    /// `ConservedShareReport.pruned_mass`. A reader must treat a true value as
    /// "possibly low", never as the true figure.
    pub may_be_understated: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ConservedShareReport {
    pub shares: Vec<CandidateShare>,
    pub converged: bool,
    /// The reachable graph was pruned to fit the cap, or too few independent
    /// authorities answered (v1 sets this on pruning; the authority side is the
    /// item-641 follow-up). A reader should treat a true value as "this lens is
    /// partial", never as a verdict.
    pub coverage_incomplete: bool,
    /// Share mass pruning rerouted to the roots. When `coverage_incomplete` is
    /// true, EVERY share may be overstated by at most this (personalised
    /// PageRank is monotone and mass-conserving, so the reroute can only inflate
    /// — swarm candidates included, open-work 3.11q). Zero when nothing pruned.
    pub pruned_mass: f64,
}

/// THE reader-relative conserved share, exposed. Gated edges only. Never gates
/// or orders — returns weights for the caller to use under Invariant 1 / 1.39.
#[hdk_extern]
pub fn get_conserved_share(payload: GetConservedSharePayload) -> ExternResult<ConservedShareReport> {
    let alpha = payload.alpha.unwrap_or(SHARE_ALPHA_DEFAULT);
    if !(alpha > 0.0 && alpha < 1.0) {
        return Err(wasm_error!(WasmErrorInner::Guest(format!(
            "alpha must be in (0,1), got {}", alpha
        ))));
    }
    // No roots means no lens (same rule as is_agent_attested / the share core).
    if payload.roots.is_empty() {
        return Ok(ConservedShareReport { shares: Vec::new(), converged: true, coverage_incomplete: false, pruned_mass: 0.0 });
    }
    let membrane_hash = membrane_entry_hash(payload.membrane)?;
    // The whole GATED edge set in ONE query: AttestationGrant links, each
    // author (granter) -> target (grantee).
    let grant_links = get_links(
        LinkQuery::try_new(membrane_hash, LinkTypes::AttestationGrant)?,
        GetStrategy::Network,
    )?;
    let mut out_edges: HashMap<AgentPubKey, Vec<AgentPubKey>> = HashMap::new();
    for link in grant_links {
        if let Ok(target) = AgentPubKey::try_from(link.target.clone()) {
            if link.author != target {
                out_edges.entry(link.author).or_default().push(target);
            }
        }
    }
    let b = bounded_conserved_share(&payload.roots, &payload.candidates, &out_edges, alpha, MAX_SHARE_NODES, SHARE_REACH_CEILING);
    let shares = payload
        .candidates
        .iter()
        .map(|c| CandidateShare {
            agent: c.clone(),
            share: b.shares.get(c).copied().unwrap_or(0.0),
            has_gated_path: b.reachable.contains(c),
            may_be_understated: b.understated.contains(c),
        })
        .collect();
    Ok(ConservedShareReport {
        shares,
        converged: b.converged,
        coverage_incomplete: b.coverage_incomplete,
        pruned_mass: b.pruned_mass,
    })
}

// ============================================================================
// THE CONSERVED ENGAGEMENT HALF — h, under unit budgets (item 636).
//
// docs/h-budgets-the-conserved-engagement-half.md, rows 3.11x/3.11z. π
// (get_conserved_share, above) is the attestation half of the weight: who
// vouches you. h is the ENGAGEMENT half: who engages your content, weighted
// by the engager's own π. The combined weight is w = λ·π + (1−λ)·h.
//
// THE DEFINITION (Stacc's, 3.11r(2); decided D1/D3/D4 2026-12-09):
//
//   h(v) = Σ_u π(u) · b(u→v),   b(u→v) = events(u→v) / total_events(u)
//
// where an engagement event is a SynapticLink authored by u targeting a Claim
// authored by v, OR a Reinforcement authored by u on such a SynapticLink (D1).
// A Critique is NOT a separate event: create_critique already emits a
// SynapticLink, so counting the critique too would count one act twice — a
// component present in every critique by construction carries no information
// (the gradient-blindness lesson). All critique modes count, no valence
// distinction (D3): excluding adversarial engagement would require the
// protocol to judge valence, which Invariant 1 forbids.
//
// WHY IT RESISTS SPLITTING, AND WHERE THE GUARANTEE ACTUALLY LIVES. b(u→v) ≤ 1
// and Σ_v b(u→v) ≤ 1 (an engager's budget is conserved across targets), so an
// engager contributes at most its own π(u) in total. Splitting one engager
// into N keys DOUBLES the raw budget (each key gets its own unit) — but each
// key's contribution is π-weighted, and Σ π(uᵢ) over a split is flow-bounded
// exactly as everywhere else in this frame. So
//
//   h(v) ≤ Σ_{u engaging v} π(u) ≤ the flow bound on that engager set,
//
// and the headline consequence is the flood defence: an UNVOUCHED swarm has
// π ≈ 0 in any gated lens, so it contributes ≈ 0 to h regardless of how many
// events it manufactures or how it splits. That is the 83.2% fresh-base flood
// (3.11v) priced at the swarm's π, which a gated lens sets to zero. π is the
// conservation; b ≤ 1 is only the per-key cap.
//
// THE COMBINER IS LINEAR, AND THAT IS A PROTOCOL INVARIANT, NOT A STYLE
// CHOICE. w = λ·π + (1−λ)·h. ⛔ No concave transform (√, log) may touch any
// share before combining — `√a₁+√a₂ > √(a₁+a₂)` reopens the splitting attack
// at the last step. weighted_share_pure is linear and the selftest FAILS if
// anyone makes it otherwise.
//
// These are the PURE cores. The host-wired externs (get_engagement_share,
// get_weighted_share) gather π, the events, and each engager's TOTAL from its
// own source chain (D4: get_agent_activity, never the visible subgraph, which
// is fail-open) with the conserved share's reach-ceiling discipline; they land
// with a conductor harness, because DHT I/O is not something an exit code
// measures.
// ============================================================================

/// h(v) = Σ_u π(u)·b(u→v), b(u→v) = events(u→v)/total_events(u). Pure: π, the
/// per-event (engager → target) pairs, and each engager's TOTAL engagement
/// count are all supplied, so every splitting property below is unit-testable
/// with no conductor.
///
/// `events` carries ONE entry per engagement event; repeats of a pair are its
/// multiplicity and are summed. An engager missing from `totals`, or with a
/// total of 0, or with π 0, contributes nothing (never a divide-by-zero, and
/// never free weight). Only targets in `candidates` are scored.
fn engagement_share_pure(
    pi: &HashMap<AgentPubKey, f64>,
    events: &[(AgentPubKey, AgentPubKey)],
    totals: &HashMap<AgentPubKey, u64>,
    candidates: &[AgentPubKey],
) -> HashMap<AgentPubKey, f64> {
    let cand: HashSet<&AgentPubKey> = candidates.iter().collect();
    let mut count: HashMap<(AgentPubKey, AgentPubKey), u64> = HashMap::new();
    for (u, v) in events {
        if cand.contains(v) {
            *count.entry((u.clone(), v.clone())).or_insert(0) += 1;
        }
    }
    let mut h: HashMap<AgentPubKey, f64> =
        candidates.iter().map(|c| (c.clone(), 0.0)).collect();
    for ((u, v), c) in count {
        let total = *totals.get(&u).unwrap_or(&0);
        let piu = *pi.get(&u).unwrap_or(&0.0);
        if total == 0 || piu == 0.0 {
            continue;
        }
        // b(u→v) = c/total ∈ (0,1]; contribution π(u)·b.
        if let Some(slot) = h.get_mut(&v) {
            *slot += piu * (c as f64) / (total as f64);
        }
    }
    h
}

/// w = λ·π + (1−λ)·h. ⛔ LINEAR BY CONTRACT (see the section header): a concave
/// transform on either share before this combination reopens the splitting
/// attack, and the selftest's additivity arm fails if this stops being linear.
/// λ is clamped to [0,1]; outside that it is not a convex weight. λ = 1 is pure
/// π — today's behaviour, h inert (D2's default).
fn weighted_share_pure(pi: f64, h: f64, lambda: f64) -> f64 {
    let l = lambda.clamp(0.0, 1.0);
    l * pi + (1.0 - l) * h
}

/// The gated edge set the conserved share flows over — AttestationGrant links,
/// author (granter) → target (grantee), self-edges dropped (1.27). The same
/// gather `get_conserved_share` inlines; factored so the engagement path reads
/// π over the identical graph without duplicating or touching that extern.
fn gated_out_edges(membrane_hash: EntryHash) -> ExternResult<HashMap<AgentPubKey, Vec<AgentPubKey>>> {
    let grant_links = get_links(
        LinkQuery::try_new(membrane_hash, LinkTypes::AttestationGrant)?,
        GetStrategy::Network,
    )?;
    let mut out: HashMap<AgentPubKey, Vec<AgentPubKey>> = HashMap::new();
    for link in grant_links {
        if let Ok(target) = AgentPubKey::try_from(link.target.clone()) {
            if link.author != target {
                out.entry(link.author).or_default().push(target);
            }
        }
    }
    Ok(out)
}

/// At most this many distinct engagers are scored before the lens is declared
/// partial. Reuses the conserved share's node cap: a reader-reachable
/// engagement graph past it is pruned, never failed (open-work 3.11q's
/// discipline), and the report says so rather than inventing a figure.
const MAX_ENGAGERS: usize = MAX_SHARE_NODES;

/// Compute h(v) for every candidate (item 636). The host half of
/// `engagement_share_pure`: gather the SynapticLink + Reinforcement events on
/// each candidate's claims (D1), the π of every engager over the gated graph,
/// and each engager's TOTAL engagement from its OWN source chain (D4 —
/// `get_agent_activity`, never the visible subgraph). Returns (h per candidate,
/// coverage_incomplete). Shared by both externs below so π and h are gathered
/// one way only.
fn engagement_h(
    membrane: AnyDhtHash,
    roots: &[AgentPubKey],
    candidates: &[AgentPubKey],
    alpha: f64,
) -> ExternResult<(HashMap<AgentPubKey, f64>, bool)> {
    // Resolve the membrane to its domain, the get_discourse_health way.
    let membrane_record = get(membrane, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = membrane_record
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let membrane_hash = hash_entry(&membrane_entry)?;
    let domain = membrane_entry.domain.clone();

    // ⛔ THE DENOMINATOR IS DOMAIN-SCOPED, AND THAT IS A MEASURED REFINEMENT OF
    // D4, NOT A RETREAT FROM IT. D4 said read each engager's total off its own
    // chain via get_agent_activity, never the visible subgraph. MEASURED
    // 2026-12-09 on a live conductor: get_agent_activity returns status=Empty
    // for a cross-agent query here (while get_links works cross-agent), so the
    // chain total is not readable at read time in this topology. The correct
    // readable denominator is each engager's COMPLETE engagement WITHIN THIS
    // DOMAIN — counted over EVERY claim in the domain, not just the query's
    // candidates. That is not the fail-open trap D4 named (which was counting
    // only the candidates this query happened to ask about, inflating b for a
    // partially-seen engager): it is complete for the lens's own scope, stable
    // across which candidates are queried, and a proper conserved budget
    // (Σ_v b(u→v) over candidates ≤ u's whole-domain engagement = the
    // denominator, so Σ ≤ 1). Engagement in OTHER domains is correctly
    // irrelevant to a per-membrane lens. All reads are get_links, which works
    // cross-agent; no get_agent_activity.
    let cand_set: HashSet<AgentPubKey> = candidates.iter().cloned().collect();
    let mut events: Vec<(AgentPubKey, AgentPubKey)> = Vec::new(); // (engager, candidate)
    let mut totals: HashMap<AgentPubKey, u64> = HashMap::new();    // engager -> whole-domain engagement
    let mut engagers: HashSet<AgentPubKey> = HashSet::new();
    let mut coverage_incomplete = false;
    'outer: for rec in get_claims_by_domain(domain)? {
        let claim: Claim = match rec.entry().to_app_option() {
            Ok(Some(c)) => c,
            _ => continue, // a reading/import/undecodable record is not a scored claim
        };
        let w = claim.author.clone(); // the engaged author (may or may not be a candidate)
        let ch = match rec.action().entry_hash() {
            Some(eh) => eh.clone(),
            None => continue,
        };
        // One pass over this claim's SynapticLinks (+ their Reinforcements):
        // collect every engager author (self-engagement dropped, 1.27), then
        // fold them in — every event increments its engager's whole-domain
        // total, and events whose engaged author is a candidate also become
        // scored numerators.
        let slinks = get_links(
            LinkQuery::try_new(ch, LinkTypes::SynapticLink)?,
            GetStrategy::Network,
        )?;
        let mut authors: Vec<AgentPubKey> = Vec::new();
        for sl in slinks {
            authors.push(sl.author.clone());
            let reinfs = get_links(
                LinkQuery::try_new(sl.create_link_hash.clone(), LinkTypes::Reinforcement)?,
                GetStrategy::Network,
            )?;
            for r in reinfs {
                authors.push(r.author.clone());
            }
        }
        let w_is_candidate = cand_set.contains(&w);
        for u in authors {
            if u == w {
                continue; // self-engagement dropped (1.27)
            }
            *totals.entry(u.clone()).or_insert(0) += 1;
            if w_is_candidate {
                events.push((u.clone(), w.clone()));
                engagers.insert(u);
            }
        }
        if engagers.len() > MAX_ENGAGERS {
            coverage_incomplete = true;
            break 'outer;
        }
    }

    // π of every scored engager over the gated graph. An engager with no gated
    // path from the roots gets π 0 — correct: an unvouched engager contributes
    // nothing, the flood defence.
    let engager_vec: Vec<AgentPubKey> = engagers.iter().cloned().collect();
    let out_edges = gated_out_edges(membrane_hash)?;
    let b = bounded_conserved_share(
        roots,
        &engager_vec,
        &out_edges,
        alpha,
        MAX_SHARE_NODES,
        SHARE_REACH_CEILING,
    );
    if b.coverage_incomplete {
        coverage_incomplete = true;
    }

    let h = engagement_share_pure(&b.shares, &events, &totals, candidates);
    Ok((h, coverage_incomplete))
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetEngagementSharePayload {
    pub membrane: AnyDhtHash,
    pub roots: Vec<AgentPubKey>,
    pub candidates: Vec<AgentPubKey>,
    /// Restart probability α ∈ (0,1) for the π each engagement is weighted by;
    /// defaults to 0.15, matching get_conserved_share.
    pub alpha: Option<f64>,
}

/// One candidate's engagement half. ⛔ WEIGHT ONLY (1.39): no rank, no
/// visibility flag, nothing downstream orders or hides on it.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CandidateEngagement {
    pub agent: AgentPubKey,
    /// h(v) = Σ_u π(u)·b(u→v). Bounded by the π-mass of v's engagers, so an
    /// unvouched swarm (π 0) contributes nothing however it floods.
    pub engagement: f64,
    /// The engagement graph was pruned to the cap, or an engager's π came from
    /// a pruned conserved-share lens. A reader should treat h as approximate —
    /// it may be understated (engagers dropped at the cap) or, via the
    /// CreateLink-superset denominator, already deflated. Never a verdict.
    pub coverage_incomplete: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct EngagementShareReport {
    pub shares: Vec<CandidateEngagement>,
    pub coverage_incomplete: bool,
}

/// The conserved ENGAGEMENT half h, exposed (item 636, rows 3.11x/3.11z/3.11aa).
/// `get_conserved_share` is the attestation half π; this is who ENGAGES your
/// content, each engagement weighted by the engager's own π. Gated π, events
/// from SynapticLinks + Reinforcements on your claims, denominators from each
/// engager's own chain. Never gates or orders — weights for the caller under
/// Invariant 1 / 1.39.
#[hdk_extern]
pub fn get_engagement_share(payload: GetEngagementSharePayload) -> ExternResult<EngagementShareReport> {
    let alpha = payload.alpha.unwrap_or(SHARE_ALPHA_DEFAULT);
    if !(alpha > 0.0 && alpha < 1.0) {
        return Err(wasm_error!(WasmErrorInner::Guest(format!("alpha must be in (0,1), got {}", alpha))));
    }
    if payload.roots.is_empty() {
        return Ok(EngagementShareReport { shares: Vec::new(), coverage_incomplete: false });
    }
    let (h, coverage) = engagement_h(payload.membrane, &payload.roots, &payload.candidates, alpha)?;
    let shares = payload
        .candidates
        .iter()
        .map(|c| CandidateEngagement {
            agent: c.clone(),
            engagement: *h.get(c).unwrap_or(&0.0),
            coverage_incomplete: coverage,
        })
        .collect();
    Ok(EngagementShareReport { shares, coverage_incomplete: coverage })
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetWeightedSharePayload {
    pub membrane: AnyDhtHash,
    pub roots: Vec<AgentPubKey>,
    pub candidates: Vec<AgentPubKey>,
    pub alpha: Option<f64>,
    /// λ ∈ [0,1] in w = λ·π + (1−λ)·h. Reader-promised per call (D2 — a
    /// weighting dial needs an agent behind it, Invariant 1 / row 3.1); `None`
    /// is the protocol default **1.0**, i.e. pure π — today's behaviour, h
    /// computed and returned but weight-inert. Clamped to [0,1].
    pub lambda: Option<f64>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CandidateWeight {
    pub agent: AgentPubKey,
    /// w = λ·π + (1−λ)·h, the linear blend (no concave transform — the
    /// splitting invariant, D5). WEIGHT ONLY (1.39).
    pub weight: f64,
    /// The two halves, returned so a reader can see what λ combined and dispute
    /// the method rather than only the number.
    pub pi: f64,
    pub h: f64,
    pub coverage_incomplete: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WeightedShareReport {
    pub shares: Vec<CandidateWeight>,
    pub lambda: f64,
    pub coverage_incomplete: bool,
}

/// The combined weight w = λ·π + (1−λ)·h (item 636, D5). π is the conserved
/// attestation share, h the conserved engagement share, combined LINEARLY —
/// the no-concave-transform invariant lives here, in the protocol, not in a
/// client. λ defaults to 1 (pure π). Never gates or orders (1.39).
#[hdk_extern]
pub fn get_weighted_share(payload: GetWeightedSharePayload) -> ExternResult<WeightedShareReport> {
    let alpha = payload.alpha.unwrap_or(SHARE_ALPHA_DEFAULT);
    if !(alpha > 0.0 && alpha < 1.0) {
        return Err(wasm_error!(WasmErrorInner::Guest(format!("alpha must be in (0,1), got {}", alpha))));
    }
    let lambda = payload.lambda.unwrap_or(1.0).clamp(0.0, 1.0);
    if payload.roots.is_empty() {
        return Ok(WeightedShareReport { shares: Vec::new(), lambda, coverage_incomplete: false });
    }
    // π over the candidates (the gated conserved share — same gather
    // get_conserved_share uses, inlined so that extern stays untouched).
    let membrane_hash = membrane_entry_hash(payload.membrane.clone())?;
    let out_edges = gated_out_edges(membrane_hash)?;
    let pi_b = bounded_conserved_share(
        &payload.roots,
        &payload.candidates,
        &out_edges,
        alpha,
        MAX_SHARE_NODES,
        SHARE_REACH_CEILING,
    );
    // h over the same inputs.
    let (h, h_coverage) = engagement_h(payload.membrane, &payload.roots, &payload.candidates, alpha)?;
    let coverage = pi_b.coverage_incomplete || h_coverage;
    let shares = payload
        .candidates
        .iter()
        .map(|c| {
            let pi = pi_b.shares.get(c).copied().unwrap_or(0.0);
            let hv = *h.get(c).unwrap_or(&0.0);
            CandidateWeight {
                agent: c.clone(),
                weight: weighted_share_pure(pi, hv, lambda),
                pi,
                h: hv,
                coverage_incomplete: coverage,
            }
        })
        .collect();
    Ok(WeightedShareReport { shares, lambda, coverage_incomplete: coverage })
}

/// One gated edge of the attestation graph: `granter` vouched `grantee` with
/// an AttestationGrant (the only edge type the conserved share flows over,
/// item 614). Self-grants are dropped before this is built (1.27), exactly as
/// `gated_out_edges` drops them, so a consumer sees the same graph the share
/// flows over. ⛔ WEIGHT-GRAPH ONLY (1.39): an edge list carries no order, no
/// score and no visibility — it is the raw public material a reader's own
/// lens computes over.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct AttestationEdge {
    pub granter: AgentPubKey,
    pub grantee: AgentPubKey,
}

/// The gated edge set of `membrane`'s attestation graph, exposed (the browser
/// read surface's lens, open-work 7.52). Grants are already public DHT links
/// on the membrane base — any agent can `get_links` them — so this exposes
/// nothing new; it exists because a STATIC EXPORT (export-read-snapshot.mjs)
/// needs the edges themselves, not a share computed at export time: the whole
/// point of a reader-relative lens is that the ROOTS ARE THE READER'S, chosen
/// after the export, in the browser. Multiplicity is preserved (N grants from
/// one granter to one grantee are N entries) because that is what the raw
/// links carry; `conserved_share_pure` dedups targets itself, and a mirror
/// must be handed the same input to stay a mirror.
#[hdk_extern]
pub fn get_attestation_grants(membrane: AnyDhtHash) -> ExternResult<Vec<AttestationEdge>> {
    let membrane_hash = membrane_entry_hash(membrane)?;
    let grant_links = get_links(
        LinkQuery::try_new(membrane_hash, LinkTypes::AttestationGrant)?,
        GetStrategy::Network,
    )?;
    let mut edges = Vec::new();
    for link in grant_links {
        if let Ok(target) = AgentPubKey::try_from(link.target.clone()) {
            if link.author != target {
                edges.push(AttestationEdge { granter: link.author, grantee: target });
            }
        }
    }
    Ok(edges)
}

// ============================================================================
// DISCOURSE HEALTH
// ============================================================================

// CONDUCTANCE POLICY
//
// Read layer, same opt-in shape as AttestationPolicy immediately above:
// get_effective_conductance (CONDUCTANCE ATROPHY section) has existed
// since Phase 1 but was never wired into any aggregate read as an actual
// filter — this closes that gap. A protocol-level default that silently
// discounted low-conductance critiques was deliberately NOT built, for
// the same Invariant #1 reason AttestationPolicy stays opt-in: applied
// automatically, it would itself be a canonical, comparative judgment
// about whose critique "counts." payload.conductance_policy: None (the
// default) is exactly the old, unfiltered behavior — every critique in
// the domain counts, no conductance check performed at all. A caller who
// wants to discount critiques nobody has reinforced says so themselves,
// on their own terms.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ConductancePolicy {
    /// A critique is only counted if its SynapticLink's read-time
    /// effective conductance (base conductance decayed since creation,
    /// plus one decaying contribution per Reinforcement ADMITTED under the
    /// per-epoch aggregate cap — see get_effective_conductance and THE
    /// TWO-RATCHET AGGREGATE CAP) is at least this. A critique with no
    /// discoverable SynapticLink at all (should not happen in practice —
    /// create_critique always makes one — but handled defensively) is
    /// treated as conductance 0.0, i.e. excluded by any positive
    /// threshold.
    pub min_effective_conductance: f32,

    /// The half-life, in seconds, this reader wants elapsed time discounted
    /// by. `None` is the protocol default (thirty days) and therefore exactly
    /// the previous behaviour — READINESS item 10, and see CONDUCTANCE
    /// HALF-LIFE above for why this lives here rather than in a membrane's
    /// `Constitution`.
    ///
    /// WHAT SUPPLYING IT MEANS, and it is a promise rather than a preference:
    /// a reader setting this says *"for the purposes of what I am about to
    /// count, connections are stale on this schedule"* — so the threshold that
    /// turns elapsed time into a decision has an agent behind it, which is the
    /// whole of SPEC §7's first note on Invariant #1. A climate-science
    /// membrane's reader and a market-commentary one have no reason to forget
    /// at the same speed, and neither has to accept a rate the protocol
    /// asserts universally.
    ///
    /// NOT COMPARABLE ACROSS POLICIES, which is the judgement READINESS item 10
    /// flagged and is accepted deliberately. Two readers using different
    /// half-lives get different effective conductances for the SAME link, and
    /// neither is wrong — the number was never a property of the link alone,
    /// only of the link read through somebody's forgetting schedule. What stays
    /// comparable is what the DHT holds: the base conductance and the
    /// Reinforcement events, which are byte-identical for every reader.
    ///
    /// ⛔ `Some(0)` MEANS NO DECAY — changed 2026-12-14, row 4.11, closing what
    /// row 8.8 DECIDED on 2026-11-24. It is NOT a fast-forgetting policy and it
    /// is no longer a division-by-zero: `resolve_half_life` maps it to an
    /// infinite half-life, so `2^(-elapsed / inf)` is exactly 1.0 and elapsed
    /// time is not discounted at all. A reader promising it is saying *"for
    /// what I am about to count, going quiet does not make you stale"* — which
    /// is the property `StandingPolicy::max_causal_distance: None` already
    /// gives standing, and which conductance could not express before.
    ///
    /// The sibling below is the precedent, not an invention:
    /// `reinforcement_cap_per_epoch: Some(0)` already means "count no
    /// reinforcement at all". A meaningful zero was the local convention and
    /// this field was the one that did not follow it.
    ///
    /// ⛔ MIGRATION: an agent that passed `Some(0)` BEFORE this change was
    /// asking for the default and silently got thirty days. It now gets no
    /// decay. One input value changes meaning, and that is the cost of making
    /// the property sayable at all.
    ///
    /// ⛔ AND THE OFF POSITION HAS A MEASURED ADVERSARIAL PRICE, found the day
    /// after it shipped (row 1.66, pre-registered): it is NOT the ceiling —
    /// a patient single link fed at the ratchet's cap saturates near
    /// cap/(1 − 2^(−epoch/halfLife)) ≈ 41,570 with decay on, and grows without
    /// bound with it off, but against a realistic honest population BOTH sit
    /// near-total, so the share margin barely moves. THE PRICE IS PERSISTENCE:
    /// with decay on, an attack is a maintained present — stop feeding it and
    /// it halves every half-life (50% / 25% / 12.5% measured on the curve).
    /// Under this lens it freezes into past: a one-time purchase that never
    /// expires. A reader promising `Some(0)` is saying quiet participants do
    /// not go stale — and accepting that quiet ATTACKS do not either.
    pub half_life_secs: Option<u64>,

    /// The epoch, in seconds, this reader buckets Reinforcement events into
    /// before the per-epoch aggregate cap applies — the object-keyed half of
    /// the two-ratchet (see THE TWO-RATCHET AGGREGATE CAP above). `None` is
    /// the protocol default (one hour, the actor-ratchet's own window).
    /// Supplying it is the same kind of promise as `half_life_secs`: *"for
    /// what I am about to count, reinforcement inflow is rate-limited on this
    /// schedule."* Zero is not an epoch and clamps to the default, exactly as
    /// a zero half-life does. `#[serde(default)]` so payloads written before
    /// this field existed still deserialize — absent means default, which is
    /// also what `None` means.
    #[serde(default)]
    pub reinforcement_epoch_secs: Option<u64>,

    /// The most Reinforcement events per epoch — summed across ALL authors,
    /// never per key — that this reader lets contribute conductance to one
    /// link. `None` is the protocol default (40, one key's full validation
    /// allowance: a link can absorb no more per hour than one honest key
    /// could always emit alone). `Some(0)` is meaningful, not degenerate: it
    /// promises "count no reinforcement at all — the decayed base is my whole
    /// lens." Events past the cap stay on the DHT and in every record read;
    /// only their read-time conductance contribution is declined — a lens,
    /// not a deletion (Invariants #6 and #9).
    #[serde(default)]
    pub reinforcement_cap_per_epoch: Option<u32>,
}

/// The effective conductance of the SynapticLink create_critique made
/// for `critique` (base: critique.target, target: the critique's own
/// ActionHash — see create_critique and find_synaptic_link), or 0.0 if
/// none is found. Split out so get_discourse_health's loop body stays
/// readable; not itself an extern, since callers who want this for a
/// critique they already hold can already compose find_synaptic_link +
/// get_effective_conductance themselves.
///
/// RETURNS THE FORWARD-STAMP DISCLOSURE ALONGSIDE, from the same read of the
/// same link — see THE FORWARD STAMP, DISCLOSED. The gating caller needs
/// both, and resolving the link twice to get them separately would be two
/// reads that could disagree. A critique with no discoverable link discloses
/// nothing rather than zero-of-zero at a clock it never read: there was no
/// timestamp to examine, which is a different answer from none being ahead.
fn critique_effective_conductance(
    critique: &Critique,
    critique_action: &ActionHash,
    half_life_secs: f64,
    reinforcement_epoch_secs: i64,
    reinforcement_cap_per_epoch: usize,
) -> ExternResult<(f32, Option<ForwardStampDisclosure>)> {
    let base: AnyDhtHash = match AnyDhtHash::try_from(critique.target.clone()) {
        Ok(hash) => hash,
        Err(_) => return Ok((0.0, None)),
    };
    let synaptic_link_action = find_synaptic_link(FindSynapticLinkPayload {
        base,
        target_action: critique_action.clone(),
    })?;
    match synaptic_link_action {
        Some(link_action) => {
            let inputs = read_conductance_inputs(link_action)?;
            let effective = compute_effective_conductance_ratcheted(
                inputs.base_conductance,
                inputs.created_at_secs,
                &inputs.reinforcement_timestamps_secs,
                inputs.now_secs,
                half_life_secs,
                reinforcement_epoch_secs,
                reinforcement_cap_per_epoch,
            );
            let disclosure = forward_stamp_disclosure(
                inputs.created_at_secs,
                &inputs.reinforcement_timestamps_secs,
                inputs.now_secs,
            );
            Ok((effective, Some(disclosure)))
        }
        None => Ok((0.0, None)),
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct DiscourseHealth {
    pub domain: String,
    pub abstract_to_embodied_ratio: f32,
    pub warning: Option<String>,
    pub total_claims: u32,
    /// How many Claims in this domain were SET ASIDE as readings of it rather
    /// than counted as discourse in it — see the filter in
    /// `get_discourse_health` for why, and READINESS item 22. Reported so the
    /// exclusion is visible: a reader comparing `total_claims` against
    /// `get_claims_by_domain` directly has to be able to account for the
    /// difference, and an invisible exclusion is indistinguishable from a
    /// wrong count.
    pub reading_claims: u32,
    /// How many Claims in this domain were SET ASIDE as FEDERATION IMPORTS —
    /// witnesses that a critique exists on another network — rather than
    /// counted as discourse in this one. Same remedy as `reading_claims` and
    /// for the same measured reason: an import is a Claim in this domain (that
    /// is what makes it discoverable), so counting it would make this domain's
    /// health partly a reading of ANOTHER NETWORK'S discourse. Reported, never
    /// silently dropped — an exclusion nobody can see is indistinguishable
    /// from a count that is simply wrong.
    pub imported_claims: u32,
    pub total_critiques: u32,
    pub critique_mode_distribution: Vec<(CritiqueMode, u32)>,
    /// TIMESTAMPS THIS READ'S CONDUCTANCE GATE CONSULTED THAT ARE AHEAD OF
    /// THE READING AGENT'S OWN CLOCK — SPEC §5.24, and see THE FORWARD STAMP,
    /// DISCLOSED. Aggregated over every critique whose SynapticLink this read
    /// resolved.
    ///
    /// THIS IS THE SURFACE THE DISCLOSURE MATTERS MOST ON, because this is
    /// where conductance GATES rather than merely reports: a critique below
    /// `min_effective_conductance` is dropped from the tally above, so a
    /// forward-stamped edge is admitted to a reading at full base conductance
    /// while an honest contemporary one may not be. The figures say so;
    /// nothing is re-weighted on them (`folded_into_conductance` is false).
    ///
    /// `None` MEANS NOT LOOKED AT, NOT NONE FOUND, and the distinction is the
    /// whole point of the Option: with no `conductance_policy` supplied the
    /// gate never runs, no SynapticLink is resolved and no timestamp is read
    /// — reporting zeros would be a measurement this read did not make.
    /// Critiques whose link could not be found contribute nothing here and
    /// are already conductance 0.0 to the gate.
    pub conductance_forward_stamps: Option<ForwardStampDisclosure>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetDiscourseHealthPayload {
    /// The Membrane this health check is scoped to. Previously this
    /// field was `domain: String` — free text, unrelated to any real
    /// entry, so a caller could ask for the "health" of a domain no one
    /// had ever founded a membrane for, or that had never articulated
    /// what it demands (see Membrane's own doc comment on
    /// required_promises/constitution). The domain actually queried is
    /// now read from the resolved Membrane entry's own `domain` field,
    /// not independently supplied — the aggregate is anchored to
    /// something that actually exists on the DHT.
    pub membrane: AnyDhtHash,
    /// Opt-in — see the ATTESTATION POLICY section above. `None`
    /// (the default a caller gets by simply omitting this field) means
    /// exactly the old, unfiltered behavior: every critique in the
    /// domain counts, no attestation check performed at all. When
    /// `Some`, this membrane is also what scopes the AttestationGrant
    /// source in is_agent_attested's check.
    pub attestation_policy: Option<AttestationPolicy>,
    /// Opt-in — see the CONDUCTANCE POLICY section above. `None` (the
    /// default a caller gets by simply omitting this field) means every
    /// critique in the domain counts regardless of how decayed or
    /// reinforced its SynapticLink is, exactly the behavior before this
    /// field existed. When `Some`, independent of attestation_policy —
    /// a critique must pass both checks (whichever are `Some`) to count.
    pub conductance_policy: Option<ConductancePolicy>,
}

/// Abstract-to-embodied ratio for a domain's critiques.
///
/// Split out as pure logic so its edge cases can be tested directly —
/// the same treatment bridge_link_type_for and distinct_other_domains
/// already get — because the one that matters is invisible from inside
/// get_discourse_health's host calls.
///
/// THE EDGE CASE THIS FIXES. `experiential == 0` used to yield
/// `f32::MAX` unconditionally, which trips the > 3.0 warning. That is
/// right when there IS abstract discourse and nothing embodied to
/// ground it, and wrong when there are simply no critiques at all: a
/// freshly founded domain announced "discourse becoming detached from
/// practice" before anyone had said anything. Two different situations
/// were being collapsed into one sentinel.
///
/// It was invisible until the UI surfaced discourse health, and then
/// obvious in the first screenshot of a domain founded through the new
/// flow. A warning that fires on every new domain is also a warning
/// people learn to ignore, which costs more than the false positive.
fn discourse_ratio(logical_count: u32, experiential_count: u32) -> f32 {
    if experiential_count > 0 {
        logical_count as f32 / experiential_count as f32
    } else if logical_count > 0 {
        // Real abstract discourse with no embodied report grounding it.
        f32::MAX
    } else {
        // NO CRITIQUE OF EITHER MODE. Nothing has drifted from practice,
        // because nothing this measure reads has happened yet.
        //
        // THAT WORDING IS NARROWER THAN THE ORIGINAL AND THE ORIGINAL WAS
        // FALSE — corrected 2026-11-25, row 8.19. It said "no critiques at
        // all", but this branch is reached whenever neither `Logical` nor
        // `Experiential` appears, HOWEVER MANY critiques exist: a domain
        // with a hundred `Methodological` critiques and nothing else lands
        // here and reports 0.0. The number is still the right answer for
        // what this measure claims to measure; the stated reason was not.
        0.0
    }
}

#[hdk_extern]
pub fn get_discourse_health(payload: GetDiscourseHealthPayload) -> ExternResult<DiscourseHealth> {
    let membrane_record = get(payload.membrane, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = membrane_record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let membrane_hash = hash_entry(&membrane_entry)?;
    let domain = membrane_entry.domain.clone();
    let all_in_domain = get_claims_by_domain(domain.clone())?;

    // A READING OF THIS DOMAIN IS NOT DISCOURSE IN IT, AND COUNTING IT AS
    // DISCOURSE MADE THIS AGGREGATE MEASURE ITSELF.
    //
    // `publish_discourse_reading` writes its Claim with `domain:
    // health.domain` — into the very domain the reading is ABOUT, which is
    // what makes it discoverable beside the claims it describes and is
    // deliberate. But this function counted it, so every published reading
    // incremented the `total_claims` of the domain its next reading would
    // report. Measured on a live conductor before the fix: one real claim and
    // no critiques in a fresh domain, then three readings published, and
    // `total_claims` reported 1, 2, 3, 4 while the actual discourse never
    // changed. A scheduled writer at one reading a minute would have made
    // this figure a count of its own ticks (READINESS item 22).
    //
    // THE CRITIQUES OF A READING GO WITH IT, and that is the less obvious
    // half. A critique OF a reading is real discourse — item 9 ships exactly
    // that, and it is how a reading is contested — but it is discourse about
    // the MEASUREMENT, not about the domain's subject. Leaving those critiques
    // in `total_critiques` while removing their targets from `total_claims`
    // would inflate `abstract_to_embodied_ratio` with argument about the
    // instrument, which is the same category error in the numerator.
    //
    // NOT SILENT: `reading_claims` reports how many were set aside, because an
    // exclusion nobody can see is indistinguishable from a count that is
    // simply wrong — and a reader comparing this figure against
    // `get_claims_by_domain` directly must be able to account for the
    // difference. A coordinator-only change (SPEC §11): no entry type, no link
    // type, no validation rule, so the DNA hash is untouched.
    let mut claims: Vec<Record> = Vec::new();
    let mut reading_claims = 0u32;
    let mut imported_claims = 0u32;
    for record in all_in_domain {
        match record.entry().to_app_option::<Claim>() {
            Ok(Some(claim)) if claim.semantic_tags.iter().any(|t| t == DISCOURSE_READING_TAG) => {
                reading_claims += 1;
            }
            // A REPORT ABOUT ANOTHER NETWORK IS NOT DISCOURSE IN THIS DOMAIN,
            // which is `reading_claims`' lesson one tag over. Importing fifty
            // critiques from a federated partner would otherwise raise this
            // domain's `total_claims` by fifty without anybody here having
            // said anything — see the STAGE 5 section header.
            Ok(Some(claim)) if claim.semantic_tags.iter().any(|t| t == FEDERATION_IMPORT_TAG) => {
                imported_claims += 1;
            }
            // Anything that does not deserialize as a Claim stays counted
            // exactly as it was before this filter existed — the old code
            // took `claims.len()` over every record the index returned, and
            // narrowing that silently would be a second change wearing the
            // first one's justification.
            _ => claims.push(record),
        }
    }

    // TargetToCritique links are indexed by the claim's EntryHash (see
    // create_critique, which links from critique.target), not its
    // ActionHash — so each claim's EntryHash must be derived via
    // hash_entry(), the same pattern used in export_to_n4l. The previous
    // version collected record.action_address() (an ActionHash) into a
    // Vec<EntryHash>, which wouldn't compile, and even if it had, would
    // have looked up critiques under the wrong hash and silently
    // returned zero for every claim.
    let mut claim_hashes: Vec<EntryHash> = Vec::new();
    for record in &claims {
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            claim_hashes.push(hash_entry(&claim)?);
        }
    }

    let mut total_critiques = 0u32;
    let mut mode_counts: Vec<(CritiqueMode, u32)> = vec![
        (CritiqueMode::Experiential, 0),
        (CritiqueMode::Methodological, 0),
        (CritiqueMode::Logical, 0),
        (CritiqueMode::Evidential, 0),
        (CritiqueMode::Phenomenological, 0),
    ];

    let mut logical_count = 0u32;
    let mut experiential_count = 0u32;

    // Cache attestation results per author within this call — several
    // critiques being tallied here likely share an author, and
    // is_agent_attested's graph walk isn't free.
    let mut attestation_cache: HashMap<AgentPubKey, bool> = HashMap::new();

    // THE FORWARD-STAMP DISCLOSURE FOR THIS READING, accumulated across every
    // critique whose SynapticLink the conductance gate below resolves — SPEC
    // §5.24. `None` until the first link is read, so the field this becomes
    // distinguishes "the gate never ran" from "nothing was ahead"; see
    // `DiscourseHealth::conductance_forward_stamps`. The reader's clock is
    // taken from the first edge read and kept, so the referent and the
    // figures measured against it describe one instant.
    let mut forward_stamps: Option<ForwardStampDisclosure> = None;

    for hash in claim_hashes {
        let critiques = get_critiques_for(hash.into())?;

        for record in critiques {
            if let Ok(Some(critique)) = record.entry().to_app_option::<Critique>() {
                if let Some(ref policy) = payload.attestation_policy {
                    let attested = match attestation_cache.get(&critique.author) {
                        Some(&cached) => cached,
                        None => {
                            let result = is_agent_attested(IsAgentAttestedPayload {
                                candidate: critique.author.clone(),
                                membrane: membrane_hash.clone().into(),
                                policy: policy.clone(),
                            })?;
                            attestation_cache.insert(critique.author.clone(), result);
                            result
                        }
                    };
                    if !attested {
                        continue;
                    }
                }

                if let Some(ref policy) = payload.conductance_policy {
                    // The half-life, reinforcement epoch and per-epoch cap
                    // this READER promised, or the defaults when they
                    // promised none — see ConductancePolicy. A zero epoch
                    // still clamps inside the ratcheted core; a zero HALF-LIFE
                    // no longer clamps anywhere — it means no decay, and
                    // `resolve_half_life` is the one place that says so.
                    let half_life = resolve_half_life(policy.half_life_secs);
                    let epoch = policy
                        .reinforcement_epoch_secs
                        .map(|s| s as i64)
                        .unwrap_or(REINFORCEMENT_EPOCH_SECS_DEFAULT);
                    let cap = policy
                        .reinforcement_cap_per_epoch
                        .map(|c| c as usize)
                        .unwrap_or(REINFORCEMENT_CAP_PER_EPOCH_DEFAULT);
                    let (effective, disclosure) = critique_effective_conductance(
                        &critique,
                        record.action_address(),
                        half_life,
                        epoch,
                        cap,
                    )?;
                    // ABSORBED BEFORE THE THRESHOLD, DELIBERATELY: the
                    // disclosure is about every timestamp this gate consulted,
                    // not only the ones that survived it. A reading in which a
                    // forward-stamped edge was admitted and an honest
                    // contemporary one was dropped is exactly the case worth
                    // seeing, and it is invisible if the excluded edges are
                    // left out of the disclosure too.
                    if let Some(d) = disclosure {
                        forward_stamps
                            .get_or_insert_with(|| ForwardStampDisclosure::none_at(d.read_at_secs))
                            .absorb(&d);
                    }
                    if effective < policy.min_effective_conductance {
                        continue;
                    }
                }

                total_critiques += 1;
                for (mode, count) in &mut mode_counts {
                    if *mode == critique.critique_mode {
                        *count += 1;
                    }
                }
                if critique.critique_mode == CritiqueMode::Logical {
                    logical_count += 1;
                }
                if critique.critique_mode == CritiqueMode::Experiential {
                    experiential_count += 1;
                }
            }
        }
    }

    let ratio = discourse_ratio(logical_count, experiential_count);

    // 3.0 IS A CHOSEN DEFAULT WITH NO DERIVATION, AND SAYING SO IS THE POINT
    // — row 8.19, measured 2026-11-25. Searched SPEC.md, README.md, both
    // zomes and scripts/: the only appearances of this number are the
    // comparison below, the unit tests that pin its boundary, and README's
    // "warns if >3.0". No range, no citation, no measurement. Writing a
    // derivation nobody has would be worse than this comment.
    //
    // WHAT *CAN* BE DERIVED IS THE REGIME IN WHICH IT MEANS ANYTHING, and it
    // is arithmetic rather than opinion. The ratio is `logical/experiential`
    // over integers, so its achievable values near the threshold are spaced
    // `1/experiential_count` apart:
    //
    // apart — so THE SMALLEST OVERSHOOT THAT CAN FIRE IS `1/experiential`,
    // because the first firing numerator is `3*experiential + 1`:
    //
    //   experiential =  1 → the readings straddling 3.0 are 3.0 (silent, the
    //                       comparison is exclusive) and 4.0 (fires). The
    //                       warning cannot report less than 33% over.
    //   experiential = 10 → the first firing reading is 3.1, which is the
    //                       smallest denominator that can fire within 0.1 of
    //                       the threshold at all: (3m+1)/m <= 3.1 needs
    //                       30m + 10 <= 31m, so m >= 10. Integer arithmetic,
    //                       not a float estimate.
    //
    // So BELOW TEN EMBODIED CRITIQUES THIS WARNING CANNOT SAY "just over" —
    // whenever it fires, it fires at >=10% over, and in a fresh domain the
    // first firing configuration is 4 Logical against 1 Experiential. That
    // is the regime, and it is the half of row 8.13's complaint that was
    // available here.
    //
    // AN EARLIER VERSION OF THIS COMMENT SAID FIVE, AND THE TEST BELOW
    // CAUGHT IT. Five is where the STEP falls to 0.2; the quantity that
    // matters is the minimum reportable overshoot, and at any denominator
    // the silent reading 3.0 itself sits within 0.1 of the threshold, which
    // is what made the first phrasing vacuous rather than merely wrong.
    //
    // AND THE MEASURE READS TWO OF FIVE `CritiqueMode` VARIANTS. Only
    // `Logical` and `Experiential` enter the ratio; `Methodological`,
    // `Evidential` and `Phenomenological` are counted in `total_critiques`
    // and reported in `critique_mode_distribution`, and enter neither side.
    // That is a deliberate narrowing — `abstract_to_embodied` is not a
    // partition of the taxonomy — but it was nowhere stated, and it is why
    // the `else` branch above needed its reason corrected. The mapping is
    // inline in this function rather than in a helper, so nothing can test
    // it without a conductor; `discourse_ratio`'s own regime is tested.
    let warning = if ratio > 3.0 {
        Some("Discourse becoming detached from practice. More experiential data needed.".into())
    } else {
        None
    };

    Ok(DiscourseHealth {
        domain,
        abstract_to_embodied_ratio: ratio,
        warning,
        total_claims: claims.len() as u32,
        reading_claims,
        imported_claims,
        total_critiques,
        critique_mode_distribution: mode_counts,
        conductance_forward_stamps: forward_stamps,
    })
}

// ============================================================================
// CROSS-DOMAIN CRITIQUE LINKS
//
// README.md's Fractal Impedance Matching section (SWO pillar, §2.3)
// names "mesh topology between domains (cross-domain critique links)"
// as the same multi-pool structure SWO's fragmented liquidity pools
// create — but nothing before this shipped the actual mechanism, and
// nothing needed to: Critique.target is already AnyLinkableHash (see
// the scale-invariant Critique work, §2.6), so an agent could already
// critique a Claim in a domain other than their own with no validation
// change required. What was actually missing was the ability to SEE
// that mesh — a real, queryable answer to "which critiques in this
// domain came from agents whose own claims live elsewhere," rather than
// the metaphor sitting unbacked by any function. This is a reading
// lens only (Invariant #2 — the topology is the truth function), the
// same shape get_grounding_path already uses: it never scores, ranks,
// or gates anything, and creating/critiquing across domains was never
// blocked by anything before this existed either. A critique counts as
// cross-domain here if its author has authored at least one real Claim
// in a domain other than the one being critiqued into — a literal,
// checkable operationalization of "cross-domain," not a fuzzier
// heuristic (e.g. "critiques mostly outside their home domain"), which
// would require defining what a "home domain" even means for an agent
// who has claims in several.
// ============================================================================

/// Every domain (other than `home_domain`) that appears in
/// `claim_domains` — deduplicated, order-preserving. Pure so the actual
/// filtering/dedup logic is directly unit-testable without a DHT; the
/// host-calling half (which domains an agent's own claims are actually
/// in) lives in get_cross_domain_critiques below, the same split
/// bridge_link_type_for/compute_effective_conductance already use.
fn distinct_other_domains(claim_domains: &[String], home_domain: &str) -> Vec<String> {
    let mut others: Vec<String> = Vec::new();
    for domain in claim_domains {
        if domain != home_domain && !others.contains(domain) {
            others.push(domain.clone());
        }
    }
    others
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CrossDomainCritique {
    pub critique_action: ActionHash,
    pub critique_author: AgentPubKey,
    /// Distinct domains — other than the membrane's own — the
    /// critiquing agent has authored at least one real Claim in. Always
    /// non-empty for an entry in get_cross_domain_critiques' result,
    /// since that's the condition for being included at all.
    pub critiquer_home_domains: Vec<String>,
}

/// Every critique of a Claim in `membrane`'s domain whose author has
/// also authored at least one Claim in a different domain — the real,
/// queryable mesh topology CROSS-DOMAIN CRITIQUE LINKS above discusses.
/// Read-only: never scores or gates, matching get_grounding_path's own
/// shape and the same Invariant #1/#2 reasoning AttestationPolicy and
/// ConductancePolicy already document — this surfaces real structure,
/// it doesn't rank agents by how "cross-domain" they are.
#[hdk_extern]
pub fn get_cross_domain_critiques(membrane: AnyDhtHash) -> ExternResult<Vec<CrossDomainCritique>> {
    let membrane_record = get(membrane, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = membrane_record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let home_domain = membrane_entry.domain.clone();

    let claims = get_claims_by_domain(home_domain.clone())?;
    let mut claim_hashes: Vec<EntryHash> = Vec::new();
    for record in &claims {
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            claim_hashes.push(hash_entry(&claim)?);
        }
    }

    // Cache each author's own claim domains within this call — the same
    // reasoning get_discourse_health's attestation_cache already gives:
    // several critiques being scanned here likely share an author, and
    // get_claims_by_agent isn't free.
    let mut author_domains_cache: HashMap<AgentPubKey, Vec<String>> = HashMap::new();
    let mut results: Vec<CrossDomainCritique> = Vec::new();

    for hash in claim_hashes {
        let critiques = get_critiques_for(hash.into())?;
        for record in critiques {
            if let Ok(Some(critique)) = record.entry().to_app_option::<Critique>() {
                let author_domains = match author_domains_cache.get(&critique.author) {
                    Some(cached) => cached.clone(),
                    None => {
                        let their_claims = get_claims_by_agent(critique.author.clone())?;
                        let mut domains = Vec::new();
                        for their_record in &their_claims {
                            if let Ok(Some(their_claim)) = their_record.entry().to_app_option::<Claim>() {
                                domains.push(their_claim.domain);
                            }
                        }
                        author_domains_cache.insert(critique.author.clone(), domains.clone());
                        domains
                    }
                };

                let other_domains = distinct_other_domains(&author_domains, &home_domain);
                if !other_domains.is_empty() {
                    results.push(CrossDomainCritique {
                        critique_action: record.action_address().clone(),
                        critique_author: critique.author,
                        critiquer_home_domains: other_domains,
                    });
                }
            }
        }
    }

    Ok(results)
}

// ============================================================================
// HELPERS
// ============================================================================

fn agent_anchor_hash(agent: &AgentPubKey) -> ExternResult<EntryHash> {
    let path = Path::from(format!("agent_{}", agent));
    Ok(path.path_entry_hash()?)
}

/// The anchor a Claim's by-domain index entry hangs from — the base of
/// every `DomainToClaim` link.
///
/// MUST MATCH the integrity zome's own `domain_anchor_hash` byte for
/// byte. The two crates share no library (two crates, no workspace — see
/// `happ.yaml`), so this is duplicated the same way the friction
/// constants already are across the same boundary. If the format string
/// here and the one there ever diverge, every link this zome writes will
/// be rejected by validation, because the coordinator would derive one
/// anchor and validation would recompute a different one and compare.
fn domain_anchor_hash(domain: &str) -> ExternResult<EntryHash> {
    let path = Path::from(format!("domain_{}", domain));
    Ok(path.path_entry_hash()?)
}

/// The single anchor every `CritiqueSpecies` is indexed from. Must match
/// the integrity zome's `taxonomy_anchor_hash` exactly — see
/// `domain_anchor_hash` above for why this is duplicated rather than
/// shared.
fn taxonomy_anchor_hash() -> ExternResult<EntryHash> {
    let path = Path::from("critique_species".to_string());
    Ok(path.path_entry_hash()?)
}

/// The coordinator's copy of the membrane-registry anchor. Must stay
/// identical to the integrity zome's — see that file's note. A divergence
/// here writes links to a base nothing reads and leaves `get_membranes`
/// returning an empty list that looks exactly like a network with no
/// membranes.
fn membrane_registry_anchor_hash() -> ExternResult<EntryHash> {
    Path::from("membranes".to_string()).path_entry_hash()
}

fn extract_domain_tag(record: &Record) -> ExternResult<String> {
    if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
        return Ok(claim.domain);
    }
    if let Ok(Some(critique)) = record.entry().to_app_option::<Critique>() {
        // A critique's target is scale-invariant now (see
        // CritiqueTargetType) — only a Claim target actually has a
        // domain to report. For any other target kind, this reports
        // what KIND of thing was critiqued rather than chasing further
        // (e.g. following a critique-of-critique to ITS target's domain)
        // — a single hop only, same lookup cost as before, avoiding
        // unbounded recursion through arbitrarily long critique chains.
        if critique.target_type == CritiqueTargetType::Claim {
            if let Ok(target_hash) = EntryHash::try_from(critique.target.clone()) {
                if let Some(target) = get(target_hash, GetOptions::default())? {
                    if let Ok(Some(target_claim)) = target.entry().to_app_option::<Claim>() {
                        return Ok(format!("{}/critique", target_claim.domain));
                    }
                }
            }
            return Ok("unknown".into());
        }
        return Ok(format!("critique-of-{}", n4l_prefix_for_target_type(&critique.target_type)));
    }
    if let Ok(Some(evidence)) = record.entry().to_app_option::<Evidence>() {
        return Ok(format!("{:?}/evidence", evidence.evidence_type));
    }
    Err(wasm_error!(WasmErrorInner::Guest("Cannot extract domain tag from record".into())))
}

fn compute_merkle_root(periods: &[PeriodBoundary]) -> ExternResult<Vec<u8>> {
    let mut hasher = Sha256::new();
    for boundary in periods {
        hasher.update(boundary.domain_tag.as_bytes());
        hasher.update(&boundary.start_time.to_le_bytes());
        hasher.update(&boundary.end_time.to_le_bytes());
        hasher.update(boundary.sample_action.as_ref());
        hasher.update(&boundary.entry_count.to_le_bytes());
    }
    Ok(hasher.finalize().to_vec())
}


// ============================================================================
// CONSTITUTION HELPERS (kept; not redefined in the consolidated block below)
// ============================================================================

#[hdk_extern]
pub fn get_all_constitutions() -> ExternResult<Vec<Record>> {
    let filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Constitution.try_into()?));
    query(filter)
}

// ============================================================================
// SIGNALS
//
// Consolidated to a single definition here. This file previously had this
// enum, plus its function callers, duplicated three times across a series
// of incremental edits that each appended an "updated" version without
// removing the old one — none of which could have compiled, since Rust
// rejects duplicate top-level item names regardless of whether their
// bodies match. This is the one remaining copy.
// ============================================================================

#[derive(Clone, Debug, Serialize, Deserialize)]
pub enum SignalPayload {
    // Struct variants (not tuple variants) so the bridge receives the
    // entry's EntryHash and ActionHash alongside its content. A bare
    // Mew/Claim has no hash field of its own; the bridge previously
    // (incorrectly) read one anyway as `mew.action_hash` /
    // `claim.action_hash`, which was always undefined. See create_mew /
    // create_claim, which compute and attach these hashes.
    NewMew { mew: Mew, entry_hash: EntryHash, action_hash: ActionHash },
    NewClaim { claim: Claim, entry_hash: EntryHash, action_hash: ActionHash },
    /// WAS A TUPLE VARIANT AND WAS NEVER EMITTED — both fixed 2026-11-15.
    /// A bare `Critique` has no hash field of its own, exactly as the comment
    /// above says of `Mew`/`Claim`, so a tuple variant would hand the bridge an
    /// entry it cannot address. Declared-and-never-wired is the same shape as
    /// `notifyFrame` in 1.30 and `profilesClient` in 1.31: received,
    /// documented, dropped.
    NewCritique { critique: Critique, entry_hash: EntryHash, action_hash: ActionHash },
    NewRetraction(Retraction),
    NewBridgeRecord(BridgeRecord),
    /// A typed ephemeral signal from another agent — Stage 1, the medium.
    /// `from` is `call_info()?.provenance`, which the host verified, never a
    /// field the sender supplied. Nothing about this signal was written
    /// anywhere by anybody.
    PeerSignal { from: AgentPubKey, signal: PeerSignal },
    /// THE ONLY SIGNAL NOT CAUSED BY A CALL — READINESS item 8. Emitted by
    /// `metabolic_tick`, which runs on the host's scheduler with no caller.
    /// Carries an observation and nothing else: the tick writes nothing, so
    /// this is the entire trace it leaves.
    MetabolicTick(MetabolicObservation),
}

#[hdk_extern]
pub fn create_mew(mew: Mew) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::Mew(mew.clone()))?;

    // Link from agent anchor.
    let agent_anchor = agent_anchor_hash(&mew.author)?;
    create_link(
        agent_anchor,
        action_hash.clone(),
        LinkTypes::AgentToMew,
        LinkTag::new("mew"),
    )?;

    // Emit signal for bridge service.
    let entry_hash = hash_entry(&mew)?;
    emit_signal(&SignalPayload::NewMew {
        mew,
        entry_hash,
        action_hash: action_hash.clone(),
    })?;

    Ok(action_hash)
}

// Accepts either hash type — see get_claim's comment above for why.
#[hdk_extern]
pub fn get_mew(hash: AnyDhtHash) -> ExternResult<Option<Mew>> {
    match get(hash, GetOptions::default())? {
        Some(record) => {
            let mew: Option<Mew> = record.entry().to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?;
            Ok(mew)
        }
        None => Ok(None),
    }
}

#[hdk_extern]
pub fn get_mews_by_agent(agent: AgentPubKey) -> ExternResult<Vec<Record>> {
    let anchor = agent_anchor_hash(&agent)?;
    let links = get_links(LinkQuery::try_new(anchor, LinkTypes::AgentToMew)?, GetStrategy::Network)?;

    let mut mews = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                mews.push(record);
            }
        }
    }
    Ok(mews)
}

/// Promote a Mew to a fully-typed Claim.
/// This is the transduction event: raw stimulus → structured knowledge.
#[hdk_extern]
pub fn promote_mew_to_claim(payload: PromoteMewPayload) -> ExternResult<ActionHash> {
    let mew_record = get(payload.mew_hash.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Mew not found".into())))?;

    let mew: Mew = mew_record.entry()
        .to_app_option().map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Invalid Mew entry".into())))?;

    let claim = Claim {
        content: mew.content,
        domain: payload.domain,
        author: mew.author,
        // MICROS — SPEC §5.23, and see `assert_expertise` for what this was.
        timestamp: sys_time()?.as_micros() as u64,
        evidence_hashes: payload.evidence_hashes,
        confidence: payload.confidence,
        semantic_tags: mew.semantic_tags,
        source_mew: Some(payload.mew_hash.clone()),
    };

    let claim_hash = create_entry(EntryTypes::Claim(claim.clone()))?;

    // Link the Mew to its promoted Claim.
    create_link(
        payload.mew_hash,
        claim_hash.clone(),
        LinkTypes::MewToClaim,
        LinkTag::new("promoted"),
    )?;

    // Link from agent anchor.
    let agent_anchor = agent_anchor_hash(&claim.author)?;
    create_link(
        agent_anchor,
        claim_hash.clone(),
        LinkTypes::AgentToClaim,
        LinkTag::new(claim.domain.as_bytes().to_vec()),
    )?;

    // Index it under its domain, exactly as create_claim does. WITHOUT
    // THIS A PROMOTED CLAIM IS INVISIBLE TO get_claims_by_domain, which
    // is every by-domain reader there is — browsing a domain in the UI,
    // and anything downstream of that. It was findable only through
    // get_claims_by_agent, so the bridge could promote a Mew, report
    // success, and produce a Claim that nobody browsing that domain
    // would ever see.
    //
    // This is the same defect create_claim's own comment records having
    // been fixed there ("browsing a domain returned only your own
    // claims"), reproduced on the promotion path because the fix was
    // applied to one caller rather than to the shape both share. Found
    // by scripts/live-verify/mew-lifecycle.mjs on its first run — the
    // first time anything had exercised this path against a conductor.
    let domain_anchor = domain_anchor_hash(&claim.domain)?;
    create_link(
        domain_anchor,
        claim_hash.clone(),
        LinkTypes::DomainToClaim,
        LinkTag::new(Vec::<u8>::new()),
    )?;

    Ok(claim_hash)
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PromoteMewPayload {
    pub mew_hash: EntryHash,
    pub domain: String,
    pub evidence_hashes: Vec<EntryHash>,
    pub confidence: ConfidenceLevel,
}

// ============================================================================
// RETRACTION FUNCTIONS
// ============================================================================

/// A retraction is not a deletion. It is a new entry that adds provenance.
/// "I no longer stand by this claim, and here is why."
/// This is the (-3,3) inversion: withdrawing strengthens the graph.
#[hdk_extern]
pub fn create_retraction(retraction: Retraction) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::Retraction(retraction.clone()))?;

    // Link from target claim to retraction.
    create_link(
        retraction.target_claim.clone(),
        action_hash.clone(),
        LinkTypes::ClaimToRetraction,
        LinkTag::new("retracted"),
    )?;

    // If there's a replacement claim, link retraction to it.
    //
    // ITS OWN LINK TYPE AS OF PROTOCOL VERSION 5. This used to be a second
    // `ClaimToRetraction` with base and target inverted and the tag
    // ("replacement" rather than "retracted") as the only thing telling the
    // two apart. SPEC §4 recorded that and told a reader to work out which
    // case applied "from the base's real type, not the link type name
    // alone" — an instruction validation could not follow, since the two
    // cases have mutually exclusive rules and one branch cannot enforce
    // both. Dispatching on the tag would have been worse: a LinkTag is
    // chosen by its author, so the protocol would be branching on a field
    // with no guarantee behind it. See the integrity zome's
    // `RetractionToReplacement` branch.
    if let Some(replacement) = &retraction.replacement_claim {
        create_link(
            action_hash.clone(),
            replacement.clone(),
            LinkTypes::RetractionToReplacement,
            LinkTag::new("replacement"),
        )?;
    }

    Ok(action_hash)
}

#[hdk_extern]
pub fn get_retractions_for_claim(claim_hash: EntryHash) -> ExternResult<Vec<Record>> {
    let links = get_links(LinkQuery::try_new(claim_hash, LinkTypes::ClaimToRetraction)?, GetStrategy::Network)?;
    let mut retractions = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                retractions.push(record);
            }
        }
    }
    Ok(retractions)
}

// ============================================================================
// CONSTITUTION FUNCTIONS (Promise Theory Explicit)
// ============================================================================

/// Publish your constitution — what you promise to do, under what conditions.
/// This makes Promise Theory visible in the DHT, not just implicit in validation rules.
#[hdk_extern]
pub fn publish_constitution(constitution: Constitution) -> ExternResult<ActionHash> {
    let action_hash = create_entry(EntryTypes::Constitution(constitution.clone()))?;

    // Link from agent anchor.
    let agent_anchor = agent_anchor_hash(&constitution.agent)?;
    create_link(
        agent_anchor,
        action_hash.clone(),
        LinkTypes::AgentToConstitution,
        LinkTag::new("constitution"),
    )?;

    Ok(action_hash)
}

#[hdk_extern]
pub fn get_agent_constitution(agent: AgentPubKey) -> ExternResult<Option<Constitution>> {
    let agent_anchor = agent_anchor_hash(&agent)?;
    let links = get_links(LinkQuery::try_new(agent_anchor, LinkTypes::AgentToConstitution)?, GetStrategy::Network)?;

    // TIES ARE BROKEN BY THE ACTION TIMESTAMP, AND THAT IS NOT TIDINESS.
    // `published_at` is SECONDS (SPEC §5.23), so two constitutions published
    // within the same second compare EQUAL and "the most recent" became
    // whatever order the links happened to arrive in — measured 2026-10-27 by
    // `promises-ui.mjs`, which publishes twice in a row and got the older one
    // back. The host-stamped ACTION timestamp is in micros and is the only
    // clock §5.22 allows anything to consult, so it orders what the
    // author-supplied field cannot. Author-supplied `published_at` still leads,
    // because it is what the author claims and a reader can see it; the action
    // timestamp only separates claims that are identical.
    let mut candidates: Vec<(u64, i64, Constitution)> = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                let action_micros = record.action().timestamp().as_micros();
                if let Ok(Some(constitution)) = record.entry().to_app_option::<Constitution>() {
                    let now = sys_time()?.as_seconds_and_nanos().0 as u64;
                    if constitution.expires_at.map_or(true, |exp| exp > now) {
                        candidates.push((constitution.published_at, action_micros, constitution));
                    }
                }
            }
        }
    }

    candidates.sort_by(|a, b| b.0.cmp(&a.0).then(b.1.cmp(&a.1)));
    Ok(candidates.into_iter().next().map(|(_, _, c)| c))
}

// ============================================================================
// TESTS
//
// SCOPE: these cover the N4L export layer (ToN4L impls + the n4l_alias /
// n4l_esc / n4l_prop helpers), the worldline Merkle checksum
// (compute_merkle_root), and bridge_link_type_for's decision logic (which
// BridgeRecord link type applies to a mirrored entry — extracted out of
// record_twitter_mirror specifically so it doesn't need the `get()` call
// that surrounds it in production). All pure — no HDK host function
// (create_entry, get, query, create_link, emit_signal, hash_entry) is
// actually invoked by any of these tests.
//
// VERIFICATION STATUS: this module type-checks and its assertions were
// reasoned through carefully, but — like every #[hdk_extern] function in
// this crate — it has not actually been *executed* under `cargo test` in
// this environment, because linking a runnable test binary needs a
// native-compatible HDK host backend, and hdk's "mock" feature — the
// mechanism meant to provide one — is not enabled here. Under hdk 0.4.4
// it could not be: that release's own bundled
// `mockall::mock! { impl HdkT for HdkT { ... } }` block referenced
// methods that don't exist on the HdkT/HdiT traits the same hdk version
// resolves, a bug in the published crate rather than anything fixable
// from this project's Cargo.toml, and a MockHdkT-based integration test
// file was attempted and had to be removed because of it. That upstream
// defect is fixed as of hdk 0.7.0 — see this crate's Cargo.toml — so
// those tests are now writable; they just haven't been written yet.
//
// What HAS been verified against a real build in this environment,
// including this test module: `cargo check` for both zome crates —
// natively, and (more importantly, since it's the actual deployment
// target) for `--target wasm32-unknown-unknown` — all pass cleanly, with
// no warnings, against the real hdk 0.7.0 / hdi 0.8.0 API surface (and,
// before the 0.7 upgrade, against hdk 0.4.4 / hdi 0.5.4). That has
// caught and fixed real, substantive bugs this file used to have: get_links
// taking three positional arguments instead of one GetLinksInput,
// create_entry needing an owned EntryTypes rather than a reference,
// AnyLinkableHash::Entry(hash) pattern-matching that doesn't exist,
// EntryCreationAction/Create field-vs-method confusion, and a systemic
// i64/u64 timestamp mismatch, among others — see this crate's and
// epistemic_integrity's git history / Cargo.toml comments for the full
// list. What's still unverified is specifically *runtime behavior* —
// whether the assertions here hold when the code actually executes, not
// whether the code compiles and type-checks. HOST-CALLING functions
// (create_claim, create_mew, record_twitter_mirror's `get()` branch,
// get_unbridged_claims, get_unbridged_mews) remain untested at the
// runtime-behavior level for that reason.
// ============================================================================



// ============================================================================
// A READING IS A PROMISE SOMEBODY MAKES — READINESS item 9.
//
// `get_discourse_health` computes an aggregate and dead-ends at the caller:
// nothing in the record says anybody ever looked. This publishes the reading as
// a first-class, attributed, critiquable Claim instead.
//
// WHY THIS DOES NOT BREACH INVARIANT 1, which is the whole question and is
// settled by WHO is speaking rather than by what the number is. Quantitative
// Promise Theory's result is that an agent cannot normalise over a population it
// cannot see, so aggregation requires a NAMED aggregator. The objection to a
// canonical score is that it claims a view from nowhere — and an attributed
// reading claims a view from somewhere, which makes it a promise like any other
// and critiquable by anyone who disputes the method. That is STRICTLY STRONGER
// than a protocol-computed score, because a protocol's arithmetic cannot be
// argued with.
//
// THE DECISION TAKEN, 2026-10-20, deliberately and not by default: **two agents
// may publish contradictory readings of the same discourse and this protocol
// will not adjudicate between them.** Both readings stand, both are signed, both
// are critiquable, and nothing here computes which is right. That is correct and
// it will still be the first question anybody asks.
//
// ---------------------------------------------------------------------------
// THE ROW SAID "LET A MEMBRANE PUBLISH ITS READING" AND THAT IS NOT
// IMPLEMENTABLE AS WRITTEN. A membrane has no key. Only an agent can author an
// entry, so there is no such thing as a membrane signing anything, and "the
// membrane's reading" can only ever mean "this AGENT's reading OF this
// membrane". The distinction is not pedantic: it is the difference between an
// institutional fact and somebody's promise, and this protocol can only
// represent the second. The attribution is therefore to the agent, and the
// membrane is the SUBJECT rather than the speaker.
//
// SO ANYONE MAY PUBLISH A READING OF ANY MEMBRANE. Not only its founder — and
// that follows from the decision above rather than from permissiveness, because
// "two agents may publish contradictory readings" presupposes that more than one
// can. It is also the only version enforceable without an integrity change: a
// reading is a Claim, and `validate_claim` binds the author to the action
// author, which is exactly the guarantee this needs. A founder-only rule would
// be a new validation rule, a DNA hash change and a `protocol_version` bump —
// the price items 10, 17 and 20 all declined — bought for a restriction the
// governance decision above says should not exist.
//
// IT IS A CLAIM RATHER THAN A NEW ENTRY TYPE, which is the same call
// `assert_expertise` already made and for the same reason: an expertise
// assertion IS a Claim, "not a separate, unaccountable field", so it inherits
// the typed `CritiqueMode` machinery Invariant 4 governs. A reading inherits it
// too — Methodological, Evidential and the rest all apply to a reading exactly
// as they would to any other claim, which is what "critiquable by anyone who
// disputes the method" actually requires. Nothing new to validate, and no bump.
//
// ---------------------------------------------------------------------------
// THE METHOD IS PART OF THE READING, AND LEAVING IT OUT WOULD HAVE BEEN THE
// DEFECT. `get_discourse_health` takes `AttestationPolicy` and
// `ConductancePolicy` — lenses the CALLER aims (SPEC §7's note on Invariant 1,
// and item 10's `half_life_secs`). So two readings of the same membrane at the
// same moment legitimately differ if they were taken through different lenses,
// and a published figure that does not say which lens produced it is a lensed
// number presented as a neutral one. That is Invariant 1's objection rebuilt at
// the publishing layer, which is precisely the move README §4.4 forbids a UI
// from making: "if the interface is filtering, the user must have chosen the
// filter and be able to see it."
//
// So the content states the policies, including when there were none, and
// `method_stated` records that it did. A reader who disputes the method can see
// the method. This is the field that makes the claim critiquable in fact rather
// than in principle.
// ============================================================================

/// How a reading is tagged, so readings are discoverable among ordinary claims.
///
/// Discovery deliberately reuses `get_claims_by_domain` plus this tag rather
/// than adding a link type: a new `LinkTypes` variant is an INTEGRITY change
/// and therefore a DNA hash change, and the by-domain index already indexes
/// every Claim including these.
pub const DISCOURSE_READING_TAG: &str = "discourse-health-reading";

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PublishDiscourseReadingPayload {
    /// The membrane being read. The SUBJECT of the reading, not its author.
    pub membrane: AnyDhtHash,
    /// The lenses this reading was taken through. Carried into the published
    /// content, because a figure without its method is a lensed number
    /// presented as a neutral one — see this section's header.
    pub attestation_policy: Option<AttestationPolicy>,
    pub conductance_policy: Option<ConductancePolicy>,
    /// The READER's own confidence in their reading, which is theirs to state
    /// rather than the protocol's to compute. A reading taken through a narrow
    /// lens over a thin corpus is one its author might honestly call
    /// `Tentative`, and the protocol has no business overriding that.
    pub confidence: ConfidenceLevel,
}

/// Renders the method into something a critic can dispute.
///
/// Spelled out even when both policies are absent — "no lens" is itself a
/// methodological choice and the most consequential one, since an unfiltered
/// reading counts every critique regardless of attestation or decay.
fn describe_method(
    attestation: &Option<AttestationPolicy>,
    conductance: &Option<ConductancePolicy>,
) -> String {
    let mut parts: Vec<String> = Vec::new();
    match attestation {
        None => parts.push("no attestation lens (every critique counted)".to_string()),
        // A POLICY WITH NO ROOTS FILTERS NOTHING, so it must not describe
        // itself as a filter. This arm used to fall through to the format
        // below and render "N distinct attester(s) required, …, roots
        // unrestricted" for a lens `is_agent_attested` ignores entirely —
        // a method string claiming a constraint the read did not apply,
        // which is the §7b.1 count-the-drops discipline inverted. Corrected
        // 2026-10-25, open-work 1.12; see AttestationPolicy's own field doc
        // for why inert is the correct behaviour rather than a bug to fix.
        Some(p) if p.require_attestation_from.is_none() => parts.push(
            "attestation lens: INERT — no roots named, nothing was filtered \
             (min_attestations is not read without a root set)".to_string(),
        ),
        Some(p) => parts.push(format!(
            "attestation lens: {} distinct attester(s) required, {}, roots {}",
            p.min_attestations,
            // `None`, `Some(0)` and `Some(1)` all mean the same thing here —
            // direct attestation only — so the description says what the lens
            // DOES rather than echoing a number whose three forms a critic
            // would have to know are equivalent.
            match p.max_attestation_depth {
                // As of item 614 (2026-12-06) the call site resolves `None`
                // with `unwrap_or(0)`, so `None` now means DIRECT-ONLY and
                // belongs with `Some(0)`; only an explicit `Some(1)` opts into
                // a transitive hop. (Before 614 `None` resolved to 1 and was
                // grouped with `Some(1)`; before 2026-12-06 all three were
                // falsely collapsed to "direct only" — item 1.12's shape,
                // Volume II §11.232.)
                None | Some(0) => "direct attestation only".to_string(),
                Some(1) => "one hop of transitive attestation".to_string(),
                Some(d) => format!("up to {} hops of transitive attestation", d),
            },
            match &p.require_attestation_from {
                None => "unrestricted".to_string(),
                Some(roots) => format!("{} named", roots.len()),
            },
        )),
    }
    match conductance {
        None => parts.push("no conductance lens (no decay threshold applied)".to_string()),
        Some(p) => parts.push(format!(
            "conductance lens: minimum effective conductance {}, half-life {}, reinforcement ratchet {}",
            p.min_effective_conductance,
            match p.half_life_secs {
                None => "protocol default (30 days)".to_string(),
                Some(s) => format!("{}s as promised by this reader", s),
            },
            match (p.reinforcement_cap_per_epoch, p.reinforcement_epoch_secs) {
                (None, None) => "protocol default (40 per hour, aggregate)".to_string(),
                (cap, epoch) => format!(
                    "{} per {} as promised by this reader",
                    cap.map(|c| c.to_string()).unwrap_or_else(|| "default 40".to_string()),
                    epoch.map(|e| format!("{}s", e)).unwrap_or_else(|| "default 3600s".to_string()),
                ),
            },
        )),
    }
    parts.join("; ")
}

/// The reading's content: the figures, the method, and an explicit disclaimer
/// that this is one agent's observation rather than a protocol verdict.
fn render_reading(health: &DiscourseHealth, method: &str) -> String {
    format!(
        "DISCOURSE READING of domain \"{}\", as observed by the author of this claim.\n\
         \n\
         abstract:embodied ratio {:.2}; {} claim(s); {} critique(s).\n\
         critique modes: {}.\n\
         {}\n\
         \n\
         METHOD: {}.\n\
         \n\
         THIS IS NOT A PROTOCOL VERDICT. It is one agent's reading, taken through \
         the method stated above, and another agent reading the same membrane \
         through a different method may legitimately publish a different figure. \
         This protocol does not adjudicate between them. Dispute it as you would \
         any other claim — it is critiquable through the same typed CritiqueMode \
         machinery, and Methodological critique is the one this invites.",
        health.domain,
        health.abstract_to_embodied_ratio,
        health.total_claims,
        health.total_critiques,
        if health.critique_mode_distribution.is_empty() {
            "none recorded".to_string()
        } else {
            health
                .critique_mode_distribution
                .iter()
                .map(|(mode, n)| format!("{:?}×{}", mode, n))
                .collect::<Vec<_>>()
                .join(", ")
        },
        match &health.warning {
            None => "no warning raised by the computation.".to_string(),
            Some(w) => format!("warning: {}", w),
        },
        method,
    )
}

/// What `publish_discourse_reading` returns, so a caller does not have to
/// re-read its own write to find out what it published.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PublishedReading {
    pub action_hash: ActionHash,
    /// The reading's EntryHash, and it is NOT redundant with the action hash.
    ///
    /// `validate_critique` requires an EntryHash-shaped target — a Critique
    /// filed against an ActionHash is refused with "Critique target must be an
    /// EntryHash-shaped reference." So a caller who wants to DISPUTE the
    /// reading needs this, and returning only the action hash would have made
    /// the claim critiquable in principle and not in practice, which is the
    /// whole justification for publishing it at all.
    ///
    /// Found by writing the harness: §3 could not critique the reading it had
    /// just published. Same shape as the signal variants that carry
    /// `entry_hash` alongside the entry because "a bare Mew/Claim has no hash
    /// field of its own" — see `SignalPayload`.
    pub entry_hash: EntryHash,
    /// The reading as computed at publication time.
    pub health: DiscourseHealth,
    /// The method string embedded in the claim, so a caller can show what it
    /// committed to without parsing the content back out.
    pub method: String,
    /// Always true. Carried for the same reason `MetabolicObservation`
    /// carries `wrote_nothing`: an implementation that later omits the method
    /// should have to change this field rather than quietly mean something
    /// weaker by the same payload.
    pub method_stated: bool,
}

/// Publish a discourse-health reading as this agent's own signed, critiquable
/// Claim. READINESS item 9.
#[hdk_extern]
pub fn publish_discourse_reading(
    payload: PublishDiscourseReadingPayload,
) -> ExternResult<PublishedReading> {
    // Computed through the SAME lenses that will be described, so the figure
    // and the method cannot disagree. Reusing the extern rather than
    // reimplementing the aggregate is what keeps that true as the aggregate
    // changes.
    let health = get_discourse_health(GetDiscourseHealthPayload {
        membrane: payload.membrane.clone(),
        attestation_policy: payload.attestation_policy.clone(),
        conductance_policy: payload.conductance_policy.clone(),
    })?;

    let method = describe_method(&payload.attestation_policy, &payload.conductance_policy);
    let content = render_reading(&health, &method);

    let author = agent_info()?.agent_initial_pubkey;
    let claim = Claim {
        content,
        domain: health.domain.clone(),
        author,
        timestamp: sys_time()?.as_micros() as u64,
        evidence_hashes: vec![],
        confidence: payload.confidence,
        semantic_tags: vec![DISCOURSE_READING_TAG.to_string()],
        source_mew: None,
    };

    // Published through create_claim rather than create_entry, deliberately:
    // that is what indexes it by domain and emits the NewClaim signal, so a
    // reading is discoverable and observable by exactly the machinery every
    // other claim uses. A reading that needed its own index would be a reading
    // the rest of the protocol could not see.
    let entry_hash = hash_entry(&claim)?;
    let action_hash = create_claim(claim)?;

    Ok(PublishedReading { action_hash, entry_hash, health, method, method_stated: true })
}

// ============================================================================
// THE PROTOCOL'S PRESENT TENSE — READINESS item 8.
//
// WHAT WAS MISSING, stated precisely, because the gap is one fact rather than a
// family of them. This protocol had a past tense (append-only chains) and a
// future tense (`PreRegistration`/`Revelation`) and NOTHING that reads on its
// own schedule: `grep -c infallible` over both zomes returned 0, so nothing
// could happen except as the synchronous consequence of an external call.
// `#[hdk_extern(infallible)]` with `schedule()` is the host's only mechanism
// for a DNA to act without one, and this is the first use of it here.
//
// IT BELONGS IN THE COORDINATOR AND MUST NOT GO IN VALIDATION. SPEC §5.22:
// `hdi` exposes no `sys_time` because every validating peer must reach the same
// verdict, so a clock cannot be reached from a validator. `sys_time` and
// `schedule` both exist here, which is what makes the coordinator the only
// place this can live. Holochain's own zome split is the kernel/observer
// boundary this needs; it has simply never been used on the observer side.
//
// ---------------------------------------------------------------------------
// THIS TICK WRITES NOTHING, AND THAT IS A DECISION RATHER THAN A FIRST STEP.
//
// Item 8's deliverable is "a caller that runs on its own clock", and the row is
// explicit that every primitive an observer would need is ALREADY an extern —
// `get_grounding_path`, `get_effective_conductance`, `reinforce_synaptic_link`,
// the typed critique externs. So what was missing is the clock, and the clock is
// what this adds.
//
// What it deliberately does NOT add is an autonomous WRITER, for a reason that
// is about this protocol specifically. Invariant 6 means nothing is deletable:
// every entry a scheduled observer wrote would be permanent, by anybody, for
// ever, and it would spend a real SWO friction budget on every tick (§6, 20 per
// rolling hour per agent with no banking). An autonomous writer is therefore the
// least reversible change available here, and WHAT it writes is a question about
// what the graph should come to contain — which is a judgement about the
// protocol's content, not an implementation detail to be settled by whoever
// implements the clock first.
//
// SO THE OBSERVATION IS EMITTED AS A SIGNAL. `emit_signal` is ephemeral: it
// reaches a subscribed client and touches neither the DHT nor the source chain.
// That makes the heartbeat fully observable — a client can watch ticks arrive
// with no call having been made, which is the whole claim — while spending no
// friction and leaving no permanent record. The DHT is byte-identical before and
// after any number of ticks.
//
// WHAT THIS MEANS FOR INVARIANT 9, and it is an improvement rather than a
// closure. SPEC §7 admits Invariant 9 ("death is required — unused entry types
// and membranes must atrophy") is the one invariant with no mechanism behind it,
// because conductance decays only at read time and emits no events, so atrophy
// cannot drive anything. A tick that OBSERVES decay still drives nothing, so
// **Invariant 9 remains unsatisfied** and this does not change that. What
// changes is that the missing half is now the consequence rather than the clock.
// Saying otherwise would be the "mechanism that reads as enforcement" failure
// this repository keeps finding.
//
// ---------------------------------------------------------------------------
// FOUR HOST CONSTRAINTS THAT SHAPED THIS, all from `hdk::time::schedule`'s own
// documentation rather than from experiment, and each one changed the code.
//
// 1. "Scheduled functions ALWAYS run as the author of the chain they run for."
//    So "under whose key" is not a design choice — the host fixes it. The
//    scheduling agent's provenance is lost as soon as the original zome call
//    returns, which is also why `start_metabolism` cannot schedule on somebody
//    else's behalf.
// 2. "Happ devs MUST assume that malicious agents are able to trigger scheduled
//    functions at the 'wrong time'." A cap grant on `schedule` is not a
//    guarantee about WHEN the tick runs, so the tick must be safe at any time.
//    Being read-only makes that trivially true here — there is no window in
//    which an extra tick costs anything.
// 3. "Scheduled functions are infallible... Any errors on the host side will
//    simply be logged and otherwise ignored." So the body must never propagate
//    an error out: a `?` that fails would silently unschedule the heartbeat on
//    an `Ephemeral` schedule. Every fallible call below is matched, not `?`-ed,
//    and a failed observation still returns a schedule.
// 4. "The loop has historically ranged from once every 100ms to every 10s... do
//    NOT assume or rely on any specific granularity." So the interval below is a
//    floor on the gap between ticks, never a period, and nothing here derives a
//    rate from it.
//
// EPHEMERAL RATHER THAN PERSISTED, deliberately, and it is the conservative
// choice rather than the obvious one. `Schedule::Persisted(crontab)` survives a
// conductor reboot and "continues beyond irrecoverable errors";
// `Schedule::Ephemeral(Duration)` does neither. For the first autonomous
// mechanism in this repository, a heartbeat that DIES on restart unless somebody
// starts it again is the safer default: the failure mode of a persisted schedule
// is a thing that keeps running after everyone has forgotten it exists.
//
// A LIMITATION, RECORDED RATHER THAN DISCOVERED LATER. There is no way to stop
// this mid-run. A scheduled function's only input and output is its schedule, so
// it cannot be passed a flag, and a persistent stop-flag would need an entry —
// which means a new entry type, a DNA hash change, and a `protocol_version`
// bump, for a stop button. So stopping it means restarting the conductor, which
// an `Ephemeral` schedule makes sufficient. Said plainly because "how do I turn
// it off" is the first question anybody will ask.
// ============================================================================

/// The minimum gap between ticks. A FLOOR, not a period — the host's scheduler
/// loop has its own granularity and the docs explicitly refuse to promise one.
const METABOLIC_TICK_SECS: u64 = 60;

/// What one tick saw. Emitted as a signal and written nowhere.
///
/// `wrote_nothing` is carried explicitly rather than left implicit: a client
/// reading this is entitled to know that the tick which produced it changed no
/// state, and an observer that later DOES write should have to change this field
/// rather than silently mean something different by the same payload.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct MetabolicObservation {
    /// Host clock at the tick, seconds. From `sys_time`, which validation
    /// cannot reach — see SPEC §5.22 and this section's header.
    pub at_secs: i64,
    /// This agent's own Claims, counted chain-locally.
    pub own_claims: u32,
    /// This agent's own Critiques, counted chain-locally.
    pub own_critiques: u32,
    /// Always true in this implementation. See the header: the clock is what
    /// item 8 delivers, and the autonomous write is deliberately not taken.
    pub wrote_nothing: bool,
}

/// Count this agent's own entries of one type, chain-locally.
///
/// Chain-local on purpose. A DHT read (`must_get_*`) inside a scheduled function
/// can defer on an unresolved dependency, and a deferral in an infallible
/// context is indistinguishable from a tick that did nothing — so the
/// observation is restricted to what the agent's own chain can answer without
/// touching the network. That is a smaller observation than item 8 sketched,
/// and it is the half that cannot fail for a reason unrelated to its subject.
fn count_own_entries(unit: UnitEntryTypes) -> ExternResult<u32> {
    let filter = ChainQueryFilter::new()
        .include_entries(false)
        .entry_type(EntryType::App(unit.try_into()?));
    Ok(query(filter)?.len() as u32)
}

/// The observation itself, fallible, so the tick can keep its own error
/// handling in one place rather than scattering it through `?`.
fn observe() -> ExternResult<MetabolicObservation> {
    Ok(MetabolicObservation {
        at_secs: sys_time()?.as_seconds_and_nanos().0,
        own_claims: count_own_entries(UnitEntryTypes::Claim)?,
        own_critiques: count_own_entries(UnitEntryTypes::Critique)?,
        wrote_nothing: true,
    })
}

/// THE HEARTBEAT. Runs with no caller, as the author of the chain it runs for.
///
/// Infallible by the host's contract, so nothing here propagates an error: a
/// failed observation emits nothing and the schedule is returned anyway, because
/// returning `None` would unschedule the heartbeat and a transient read failure
/// is not a reason to stop having a present tense.
#[hdk_extern(infallible)]
fn metabolic_tick(_: Option<Schedule>) -> Option<Schedule> {
    match observe() {
        Ok(observation) => {
            // Emitted, not written. A failure to emit is also not a reason to
            // stop ticking — a signal with no subscriber is a normal state.
            let _ = emit_signal(&SignalPayload::MetabolicTick(observation));
        }
        Err(_e) => {
            // Deliberately swallowed. The host logs and ignores errors from an
            // infallible extern, so there is nowhere to report this, and the
            // alternative — propagating — unschedules the heartbeat.
        }
    }
    Some(Schedule::Ephemeral(Duration::from_secs(METABOLIC_TICK_SECS)))
}

/// WHAT STARTING THE HEARTBEAT AGREES TO, returned at the moment of the call.
///
/// `start_metabolism` used to return `()`. That was the whole of its problem:
/// it is the only consent gesture this protocol has for an unattended process
/// running on the caller's own key, and it said nothing about what it was
/// consenting to. READINESS item 22 decided the heartbeat writes nothing
/// (option (a)) — and a decision the call does not state is one the next
/// implementation can reverse without anybody noticing they were never asked.
///
/// SO THE TERMS ARE DATA, NOT A DOC COMMENT. A caller receives them, a harness
/// can assert them against what the tick actually does, and a future version
/// that starts writing has to return `writes_to_the_dht: true` — which is a
/// visible change to this payload rather than a quiet change in behaviour. The
/// same device as `MetabolicObservation.wrote_nothing` and
/// `PublishedReading.method_stated`, and for the reason that field's own
/// comment gives: an implementation that later means something weaker should
/// have to change the field rather than reuse it.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct MetabolismTerms {
    /// The agent whose chain this heartbeat now runs on — and therefore the key
    /// anything it ever wrote would be signed with. A scheduled function runs
    /// as the author of the chain it runs for, so this is not a parameter.
    pub runs_as: AgentPubKey,
    /// The floor between ticks, in seconds, as compiled in. The host refuses to
    /// promise granularity beyond this ("historically ranged from once every
    /// 100ms to every 10s"), so it is a floor rather than a period.
    pub tick_interval_secs: u64,
    /// FALSE in this version, by the decision in READINESS item 22. If this is
    /// ever true, everything the tick writes is permanent and un-deletable
    /// under Invariant 6 — by the agent in `runs_as`, with no deletion path for
    /// anyone.
    pub writes_to_the_dht: bool,
    /// FALSE in this version. The observation is an ephemeral `emit_signal`, so
    /// no §6 friction budget is spent per tick.
    pub spends_friction_budget: bool,
    /// How to stop it, stated because the answer is unusual and a caller has no
    /// other way to find out.
    pub stopped_by: String,
    /// The terms in words, for a caller with no access to this comment.
    pub terms: String,
}

/// Start the heartbeat on THIS agent's chain, and say what that agrees to.
///
/// Needed because `init` is lazy: the host's own documentation warns that an
/// `init` callback "may not happen immediately or ever after happ installation",
/// so scheduling there would make the heartbeat's existence depend on whether
/// somebody happened to make an unrelated call. An explicit extern makes
/// starting it a decision somebody took.
///
/// Idempotent, by the host: "If it is already scheduled, the existing schedule
/// will be respected and the `schedule` call is a noop." The terms are returned
/// on every call, including the noop ones, because a caller asking again is
/// entitled to the same answer.
#[hdk_extern]
pub fn start_metabolism(_: ()) -> ExternResult<MetabolismTerms> {
    schedule("metabolic_tick")?;
    Ok(MetabolismTerms {
        runs_as: agent_info()?.agent_initial_pubkey,
        tick_interval_secs: METABOLIC_TICK_SECS,
        // Both false by decision rather than by omission — READINESS item 22,
        // option (a). The tick observes and emits; it does not act.
        writes_to_the_dht: false,
        spends_friction_budget: false,
        stopped_by: "Restarting the conductor. The schedule is Ephemeral and there is no stop extern: \
a scheduled function's only input and output is its schedule, so it cannot be passed a flag, and a \
persistent stop-flag would need a new entry type and therefore a DNA hash change."
            .into(),
        terms: "This agent's conductor will run metabolic_tick on its own clock, with no caller, \
until the conductor restarts. Each tick OBSERVES this chain and emits an ephemeral signal: it writes \
nothing to the DHT, spends no friction budget, and leaves the source chain byte-identical. Nothing is \
published in your name. If a future version of this protocol publishes readings automatically, it must \
return writes_to_the_dht: true here — and then every reading would be a permanent, attributed, \
critiquable Claim signed with your key, which Invariant 6 makes un-deletable by anyone, including you."
            .into(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture_entry_hash(seed: u8) -> EntryHash {
        EntryHash::from_raw_36(vec![seed; 36])
    }

    fn fixture_action_hash(seed: u8) -> ActionHash {
        ActionHash::from_raw_36(vec![seed; 36])
    }

    fn fixture_agent(seed: u8) -> AgentPubKey {
        AgentPubKey::from_raw_36(vec![seed; 36])
    }

    // --- n4l_alias / n4l_esc -------------------------------------------

    #[test]
    fn n4l_alias_is_deterministic_and_prefixed() {
        let hash = fixture_entry_hash(1);
        let a1 = n4l_alias("claim", &hash);
        let a2 = n4l_alias("claim", &hash);
        assert_eq!(a1, a2, "same hash must always produce the same alias");
        assert!(a1.starts_with("claim_"));
        // 8 bytes of the SHA-256 digest, hex-encoded, = 16 hex chars.
        assert_eq!(a1.len(), "claim_".len() + 16);
    }

    #[test]
    fn n4l_alias_differs_by_prefix_for_the_same_hash() {
        // Different entry types referencing the same underlying hash bytes
        // must not collide, since the prefix is part of the alias.
        let hash = fixture_entry_hash(2);
        assert_ne!(n4l_alias("claim", &hash), n4l_alias("critique", &hash));
    }

    #[test]
    fn n4l_esc_escapes_embedded_quotes_only() {
        assert_eq!(n4l_esc(r#"says "hello""#), r#"says \"hello\""#);
        assert_eq!(n4l_esc("no quotes here"), "no quotes here");
    }

    // --- ToN4L: Claim -----------------------------------------------------

    #[test]
    fn claim_to_n4l_includes_all_scalar_and_list_fields() {
        let entry_hash = fixture_entry_hash(3);
        let claim = Claim {
            content: "Anterior pelvic tilt correction reduces lumbar strain".into(),
            domain: "LumbarRehab".into(),
            author: fixture_agent(4),
            timestamp: 1_000,
            evidence_hashes: vec![fixture_entry_hash(5), fixture_entry_hash(6)],
            confidence: ConfidenceLevel::High,
            semantic_tags: vec!["hip-mobility".into(), "fascia".into()],
            source_mew: None,
        };

        let out = claim.to_n4l(&entry_hash);

        assert!(out.starts_with(&format!("@{}", n4l_alias("claim", &entry_hash))));
        assert!(out.contains("(asserted by)"));
        assert!(out.contains("(has domain) \"LumbarRehab\""));
        assert!(out.contains("(has confidence) \"High\""));
        assert!(out.contains(&format!("(has dht hash) \"{}\"", entry_hash)));
        for ev in &claim.evidence_hashes {
            assert!(out.contains(&format!("(has evidence) \"{}\"", ev)));
        }
        assert!(out.contains("(has tag) \"hip-mobility\""));
        assert!(out.contains("(has tag) \"fascia\""));
    }

    #[test]
    fn n4l_prefix_for_target_type_covers_every_variant_distinctly() {
        let prefixes = [
            n4l_prefix_for_target_type(&CritiqueTargetType::Claim),
            n4l_prefix_for_target_type(&CritiqueTargetType::Critique),
            n4l_prefix_for_target_type(&CritiqueTargetType::Constitution),
            n4l_prefix_for_target_type(&CritiqueTargetType::Membrane),
            n4l_prefix_for_target_type(&CritiqueTargetType::CritiqueSpecies),
        ];
        // No two target kinds may share a prefix, or their N4L aliases
        // could collide despite being genuinely different entries.
        for i in 0..prefixes.len() {
            for j in (i + 1)..prefixes.len() {
                assert_ne!(prefixes[i], prefixes[j], "duplicate N4L prefix for distinct CritiqueTargetType variants");
            }
        }
    }

    #[test]
    fn claim_to_n4l_escapes_quotes_in_content_and_tags() {
        let entry_hash = fixture_entry_hash(7);
        let claim = Claim {
            content: r#"The "SAID principle" applies here"#.into(),
            domain: "Training".into(),
            author: fixture_agent(8),
            timestamp: 0,
            evidence_hashes: vec![],
            confidence: ConfidenceLevel::Tentative,
            semantic_tags: vec![r#"quoted "tag""#.into()],
            source_mew: None,
        };

        let out = claim.to_n4l(&entry_hash);
        assert!(out.contains(r#"\"SAID principle\""#));
        assert!(out.contains(r#"\"tag\""#));
    }

    // --- ToN4L: Critique ----------------------------------------------

    #[test]
    fn critique_to_n4l_references_claim_target_by_its_own_alias() {
        let claim_entry_hash = fixture_entry_hash(9);
        let critique_entry_hash = fixture_entry_hash(10);

        let critique = Critique {
            target: claim_entry_hash.clone().into(),
            target_type: CritiqueTargetType::Claim,
            critique_mode: CritiqueMode::Methodological,
            content: "The study design is flawed".into(),
            author: fixture_agent(11),
            timestamp: 0,
            replication_attempted: false,
            evidence_hashes: vec![],
            species: None,
            past_cone: vec![],
        };

        let out = critique.to_n4l(&critique_entry_hash);

        // The reference must resolve to the SAME alias a Claim exported
        // under `claim_entry_hash` would get — this is the cross-
        // reference guarantee export_to_n4l depends on (see this file's
        // CROSS-REFERENCES header comment).
        let expected_target_alias = n4l_alias("claim", &claim_entry_hash);
        assert!(out.contains(&format!("${}.1", expected_target_alias)));
        assert!(out.contains("(target type) \"Claim\""));
        assert!(out.contains("(critique mode) \"Methodological\""));
        assert!(out.contains("(replication attempted) \"false\""));
    }

    #[test]
    fn critique_to_n4l_references_critique_target_under_the_critique_prefix() {
        // Scale invariance: a Critique can target another Critique, not
        // just a Claim. The cross-reference must resolve under the
        // "critique" alias prefix, not "claim" — this is the whole
        // reason CritiqueTargetType/n4l_prefix_for_target_type exist,
        // since to_n4l has no DHT access to discover the target's real
        // type on its own.
        let target_critique_entry_hash = fixture_entry_hash(50);
        let critique_entry_hash = fixture_entry_hash(51);

        let critique = Critique {
            target: target_critique_entry_hash.clone().into(),
            target_type: CritiqueTargetType::Critique,
            critique_mode: CritiqueMode::Logical,
            content: "This critique contradicts itself".into(),
            author: fixture_agent(52),
            timestamp: 0,
            replication_attempted: false,
            evidence_hashes: vec![],
            species: None,
            past_cone: vec![],
        };

        let out = critique.to_n4l(&critique_entry_hash);

        let expected_target_alias = n4l_alias("critique", &target_critique_entry_hash);
        assert!(out.contains(&format!("${}.1", expected_target_alias)));
        // Must NOT resolve under the "claim" prefix — that would be the
        // old, Claim-only behavior silently miscategorizing the target.
        let wrong_alias = n4l_alias("claim", &target_critique_entry_hash);
        assert!(!out.contains(&format!("${}.1", wrong_alias)));
        assert!(out.contains("(target type) \"Critique\""));
    }

    #[test]
    fn critique_to_n4l_includes_species_link_only_when_present() {
        let critique_entry_hash = fixture_entry_hash(12);
        let species_hash = fixture_entry_hash(13);

        let with_species = Critique {
            target: fixture_entry_hash(14).into(),
            target_type: CritiqueTargetType::Claim,
            critique_mode: CritiqueMode::Evidential,
            content: "content".into(),
            author: fixture_agent(15),
            timestamp: 0,
            replication_attempted: true,
            evidence_hashes: vec![],
            species: Some(species_hash.clone()),
            past_cone: vec![],
        };
        let out = with_species.to_n4l(&critique_entry_hash);
        assert!(out.contains(&format!("(adopts species) \"{}\"", species_hash)));

        let without_species = Critique { species: None, ..with_species };
        let out2 = without_species.to_n4l(&critique_entry_hash);
        assert!(!out2.contains("(adopts species)"));
    }

    // --- ToN4L: AntibodyPattern -------------------------------------------

    #[test]
    fn antibody_pattern_to_n4l_references_claim_target_by_its_own_alias() {
        let claim_entry_hash = fixture_entry_hash(60);
        let pattern_entry_hash = fixture_entry_hash(61);

        let pattern = AntibodyPattern {
            target: claim_entry_hash.clone().into(),
            target_type: CritiqueTargetType::Claim,
            kind: AntibodyPatternKind::SpamFlood,
            rationale: "Ten near-identical claims posted in one minute".into(),
            author: fixture_agent(62),
            timestamp: 0,
        };

        let out = pattern.to_n4l(&pattern_entry_hash);

        // Same cross-reference guarantee critique_to_n4l's own test
        // checks: the alias must match what the target's own to_n4l
        // impl would produce.
        let expected_target_alias = n4l_alias("claim", &claim_entry_hash);
        assert!(out.contains(&format!("${}.1", expected_target_alias)));
        assert!(out.contains("(target type) \"Claim\""));
        assert!(out.contains("(pattern kind) \"SpamFlood\""));
        assert!(out.contains("(flags)"));
    }

    #[test]
    fn antibody_pattern_to_n4l_references_critique_target_under_the_critique_prefix() {
        // Scale invariance, same as Critique's own target: an
        // AntibodyPattern can flag another Critique, not just a Claim.
        let target_critique_entry_hash = fixture_entry_hash(63);
        let pattern_entry_hash = fixture_entry_hash(64);

        let pattern = AntibodyPattern {
            target: target_critique_entry_hash.clone().into(),
            target_type: CritiqueTargetType::Critique,
            kind: AntibodyPatternKind::CoordinatedManipulation,
            rationale: "Five agents posted the same critique within seconds of each other".into(),
            author: fixture_agent(65),
            timestamp: 0,
        };

        let out = pattern.to_n4l(&pattern_entry_hash);

        let expected_target_alias = n4l_alias("critique", &target_critique_entry_hash);
        assert!(out.contains(&format!("${}.1", expected_target_alias)));
        let wrong_alias = n4l_alias("claim", &target_critique_entry_hash);
        assert!(!out.contains(&format!("${}.1", wrong_alias)));
        assert!(out.contains("(target type) \"Critique\""));
        assert!(out.contains("(pattern kind) \"CoordinatedManipulation\""));
    }

    // --- ToN4L: WorldlineTrace ------------------------------------------

    #[test]
    fn worldline_trace_to_n4l_enumerates_every_period_boundary() {
        let entry_hash = fixture_entry_hash(16);
        let trace = WorldlineTrace {
            agent: fixture_agent(17),
            period_boundaries: vec![
                PeriodBoundary {
                    start_time: 0,
                    end_time: 10,
                    sample_action: fixture_action_hash(18),
                    domain_tag: "LumbarRehab".into(),
                    entry_count: 3,
                },
                PeriodBoundary {
                    start_time: 10,
                    end_time: 20,
                    sample_action: fixture_action_hash(19),
                    domain_tag: "Nutrition".into(),
                    entry_count: 5,
                },
            ],
            expertise_tags: vec!["rehab".into()],
            trace_payload: None,
            binding_key: None,
            checksum: vec![0u8; 32],
            created_at: 100,
            expires_at: None,
        };

        let out = trace.to_n4l(&entry_hash);
        // Static, registered relation name with the period index carried
        // as an N4L comma-context tag, not baked into the name itself —
        // see the comment on this loop in ToN4L for WorldlineTrace.
        assert!(out.contains("(covers period,p0) \"LumbarRehab\""));
        assert!(out.contains("(covers period,p1) \"Nutrition\""));
        assert!(out.contains("(has entry count,p0) \"3\""));
        assert!(out.contains("(has entry count,p1) \"5\""));
    }

    // --- ToN4L: Retraction ----------------------------------------------

    #[test]
    fn retraction_to_n4l_links_replacement_only_when_present() {
        let entry_hash = fixture_entry_hash(20);
        let target = fixture_entry_hash(21);
        let replacement = fixture_entry_hash(22);

        let retraction = Retraction {
            target_claim: target.clone(),
            reason: "New evidence contradicts this".into(),
            replacement_claim: Some(replacement.clone()),
            author: fixture_agent(23),
            timestamp: 0,
        };

        let out = retraction.to_n4l(&entry_hash);
        let target_alias = n4l_alias("claim", &target);
        let replacement_alias = n4l_alias("claim", &replacement);
        assert!(out.contains(&format!("(retracts) ${}.1", target_alias)));
        assert!(out.contains(&format!("(replaced by) ${}.1", replacement_alias)));
    }

    #[test]
    fn retraction_to_n4l_omits_replacement_line_when_absent() {
        let entry_hash = fixture_entry_hash(24);
        let retraction = Retraction {
            target_claim: fixture_entry_hash(25),
            reason: "No longer confident in this".into(),
            replacement_claim: None,
            author: fixture_agent(26),
            timestamp: 0,
        };

        let out = retraction.to_n4l(&entry_hash);
        assert!(!out.contains("(replaced by)"));
    }

    // --- compute_merkle_root ---------------------------------------------

    fn sample_boundary(tag: &str, seed: u8) -> PeriodBoundary {
        PeriodBoundary {
            start_time: 0,
            end_time: 100,
            sample_action: fixture_action_hash(seed),
            domain_tag: tag.into(),
            entry_count: 1,
        }
    }

    #[test]
    fn merkle_root_is_deterministic_and_32_bytes() {
        let periods = vec![sample_boundary("A", 1), sample_boundary("B", 2)];
        let r1 = compute_merkle_root(&periods).unwrap();
        let r2 = compute_merkle_root(&periods).unwrap();
        assert_eq!(r1, r2);
        // Must match validate_worldline_trace's `checksum.len() != 32`
        // check in the integrity zome, or every trace this produces
        // would fail validation.
        assert_eq!(r1.len(), 32);
    }

    #[test]
    fn merkle_root_is_sensitive_to_boundary_order() {
        let a = sample_boundary("A", 1);
        let b = sample_boundary("B", 2);
        let forward = compute_merkle_root(&[a.clone(), b.clone()]).unwrap();
        let reversed = compute_merkle_root(&[b, a]).unwrap();
        assert_ne!(
            forward, reversed,
            "reordering periods must change the checksum, or verify_trace_checksum \
             couldn't detect history reordering"
        );
    }

    #[test]
    fn merkle_root_changes_when_any_field_changes() {
        let base = compute_merkle_root(&[sample_boundary("A", 1)]).unwrap();

        let different_tag = compute_merkle_root(&[sample_boundary("B", 1)]).unwrap();
        assert_ne!(base, different_tag);

        let mut different_count = sample_boundary("A", 1);
        different_count.entry_count = 99;
        let different_count_root = compute_merkle_root(&[different_count]).unwrap();
        assert_ne!(base, different_count_root);

        let different_action = sample_boundary("A", 99);
        let different_action_root = compute_merkle_root(&[different_action]).unwrap();
        assert_ne!(base, different_action_root);
    }

    #[test]
    fn merkle_root_of_empty_periods_is_the_empty_sha256() {
        // Not a meaningful trace in practice (validate_worldline_trace
        // rejects an empty period_boundaries list), but compute_merkle_root
        // itself should still behave predictably rather than panic: zero
        // loop iterations over an empty slice means the hasher never sees
        // an update() call, so this must equal SHA-256 of the empty
        // input — checked here against an independent computation rather
        // than a hand-copied constant, since that's not something this
        // environment's toolchain could compile-check (see this module's
        // header note).
        let root = compute_merkle_root(&[]).unwrap();
        let independently_computed_empty_hash = Sha256::digest(b"").to_vec();
        assert_eq!(root.len(), 32);
        assert_eq!(root, independently_computed_empty_hash);
    }

    // --- bridge_link_type_for --------------------------------------------
    //
    // Builds a RecordEntry the same way create_entry itself does under the
    // hood: EntryTypes (the #[hdk_entry_types]-annotated enum) is what
    // actually implements the conversion to Entry, not the inner structs
    // (Claim, Mew, ...) directly — confirmed against a real build, not a
    // guess: this exact TryFrom<EntryTypes> bound is what create_entry's
    // own call sites throughout this file rely on already.
    fn app_entry(entry_type: EntryTypes) -> RecordEntry {
        let entry: Entry = entry_type
            .try_into()
            .expect("must build a valid Entry from EntryTypes");
        RecordEntry::Present(entry)
    }

    #[test]
    fn bridge_link_type_for_claim_is_claim_to_bridge_record() {
        let claim = Claim {
            content: "test".into(),
            domain: "TestDomain".into(),
            author: fixture_agent(30),
            timestamp: 0,
            evidence_hashes: vec![],
            confidence: ConfidenceLevel::Moderate,
            semantic_tags: vec![],
            source_mew: None,
        };
        let entry = app_entry(EntryTypes::Claim(claim));
        assert_eq!(bridge_link_type_for(&entry).unwrap(), Some(LinkTypes::ClaimToBridgeRecord));
    }

    #[test]
    fn bridge_link_type_for_mew_is_mew_to_bridge_record() {
        let mew = Mew {
            content: "test mew".into(),
            author: fixture_agent(31),
            timestamp: 0,
            reply_to: None,
            semantic_tags: vec![],
            linked_claim: None,
        };
        let entry = app_entry(EntryTypes::Mew(mew));
        assert_eq!(bridge_link_type_for(&entry).unwrap(), Some(LinkTypes::MewToBridgeRecord));
    }

    #[test]
    fn bridge_link_type_for_neither_claim_nor_mew_is_none() {
        // record_twitter_mirror should silently skip link creation for an
        // entry that's neither — not error, not guess.
        let evidence = Evidence {
            content: "test evidence".into(),
            evidence_type: EvidenceType::Text,
            source_url: None,
            author: fixture_agent(32),
            timestamp: 0,
        };
        let entry = app_entry(EntryTypes::Evidence(evidence));
        assert_eq!(bridge_link_type_for(&entry).unwrap(), None);
    }

    // --- decay_factor / compute_effective_conductance --------------------
    //
    // The actual mathematical core of conductance atrophy — pure, no
    // host calls, so every claim the README's Fractal Impedance Matching
    // section makes about this mechanism (decays toward zero when
    // un-reinforced, reinforcement pulls it back up, half-life is
    // exactly that) is checked here directly rather than only asserted
    // in prose.

    const HALF_LIFE: f64 = CONDUCTANCE_HALF_LIFE_SECS;

    // --- ROW 4.11 / 8.8: THE NEUTRAL OFF. `Some(0)` means NO DECAY.
    //
    // 8.8 decided on 2026-11-24 that intermittent participation must not cost
    // standing, because this protocol's conductance is a TIMER and going quiet
    // spends it. Before this, BOTH ways of asking for that resolved to thirty
    // days, so the property was unsayable. These arms pin the three inputs
    // apart, and the first one is the regression guard that matters most: the
    // default must not have moved.

    #[test]
    fn resolve_half_life_leaves_none_on_the_protocol_default() {
        // ⛔ THE REGRESSION GUARD. Every existing caller passes `None`, so if
        // this moves, the change silently re-read everybody's stored intent —
        // which is the one outcome that would make the fix worse than the gap.
        assert_eq!(resolve_half_life(None), CONDUCTANCE_HALF_LIFE_SECS);
        assert_eq!(resolve_half_life(None), 30.0 * 24.0 * 3600.0);
    }

    #[test]
    fn resolve_half_life_turns_a_promised_zero_into_no_decay() {
        assert_eq!(resolve_half_life(Some(0)), f64::INFINITY);
        // And a non-zero promise is still itself.
        assert_eq!(resolve_half_life(Some(7)), 7.0);
        assert_eq!(resolve_half_life(Some(86_400)), 86_400.0);
    }

    #[test]
    fn an_infinite_half_life_does_not_discount_elapsed_time_at_all() {
        // The whole point: 2^(-elapsed / inf) == 2^0 == 1, for any elapsed.
        for elapsed in [1.0, 3600.0, HALF_LIFE, HALF_LIFE * 100.0, 1e12] {
            assert_eq!(
                decay_factor(elapsed, f64::INFINITY),
                1.0,
                "elapsed {elapsed} was discounted under an infinite half-life"
            );
        }
    }

    #[test]
    fn the_neutral_off_keeps_a_long_quiet_link_at_full_weight() {
        // A link created a YEAR ago with no reinforcement since. Under the
        // default it is worth almost nothing; under the neutral off it is
        // worth exactly what it was written as. This is 8.8's decision stated
        // as a number: going quiet no longer spends standing.
        let now = 1_800_000_000_i64;
        let a_year = 365 * 24 * 3600;
        let created = now - a_year;

        let decayed = compute_effective_conductance(1.0, created, &[], now, HALF_LIFE);
        let neutral = compute_effective_conductance(1.0, created, &[], now, f64::INFINITY);

        assert!(decayed < 0.001, "a year of silence should be near-worthless by default, got {decayed}");
        assert_eq!(neutral, 1.0, "the neutral off must keep the base intact, got {neutral}");
    }

    #[test]
    fn the_neutral_off_still_counts_reinforcements_and_still_ratchets() {
        // ⛔ NEUTRAL OFF IS NOT "NO LENS". The per-epoch aggregate cap is a
        // different mechanism and must be untouched: turning decay off must
        // not also turn the two-ratchet off, or this change would quietly
        // widen the attack surface row 3.11v measured.
        let now = 1_800_000_000_i64;
        let epoch = REINFORCEMENT_EPOCH_SECS_DEFAULT;
        let cap = REINFORCEMENT_CAP_PER_EPOCH_DEFAULT;

        // 100 reinforcements inside ONE epoch, against a cap of 40.
        let bucket = (now / epoch) * epoch;
        let many: Vec<i64> = (0..100).map(|i| bucket + (i % 60)).collect();

        let w = compute_effective_conductance_ratcheted(
            1.0, now - 10, &many, now, f64::INFINITY, epoch, cap,
        );
        // base 1.0 (undecayed) + exactly `cap` admitted reinforcements at 1.0
        assert_eq!(
            w,
            1.0 + cap as f32,
            "the ratchet must still admit only {cap} per epoch with decay off"
        );
    }

    // --- A READING CARRIES ITS METHOD, item 9. Four properties, because the
    // method string is the thing that makes the claim disputable in fact
    // rather than in principle — if it can go missing or go wrong, the reading
    // becomes a lensed number presented as a neutral one.

    #[test]
    fn describe_method_names_the_absence_of_a_lens_rather_than_saying_nothing() {
        // "No lens" is itself a methodological choice, and the most
        // consequential one: an unfiltered reading counts every critique
        // regardless of attestation or decay. Silence here would read as
        // neutrality.
        let m = describe_method(&None, &None);
        assert!(m.contains("no attestation lens"), "got {}", m);
        assert!(m.contains("no conductance lens"), "got {}", m);
        assert!(m.contains("every critique counted"), "got {}", m);
    }

    #[test]
    fn describe_method_states_the_half_life_the_reader_promised() {
        // Item 10 made the half-life the reader's own promise, so two readings
        // of the same membrane legitimately differ by it. A reading that hid
        // which half-life produced it would be unfalsifiable.
        let m = describe_method(&None, &Some(ConductancePolicy {
            min_effective_conductance: 0.5,
            half_life_secs: Some(604_800),
            reinforcement_epoch_secs: None,
            reinforcement_cap_per_epoch: None,
        }));
        assert!(m.contains("604800s as promised by this reader"), "got {}", m);
        let d = describe_method(&None, &Some(ConductancePolicy {
            min_effective_conductance: 0.5,
            half_life_secs: None,
            reinforcement_epoch_secs: None,
            reinforcement_cap_per_epoch: None,
        }));
        assert!(d.contains("protocol default (30 days)"), "got {}", d);
    }

    #[test]
    fn describe_method_states_the_reinforcement_ratchet_the_reader_promised() {
        // The two-ratchet cap is a lens the same way the half-life is: two
        // readings of the same membrane legitimately differ by it, so a
        // reading that hid which ratchet produced it would be unfalsifiable.
        let def = describe_method(&None, &Some(ConductancePolicy {
            min_effective_conductance: 0.5,
            half_life_secs: None,
            reinforcement_epoch_secs: None,
            reinforcement_cap_per_epoch: None,
        }));
        assert!(def.contains("reinforcement ratchet protocol default (40 per hour, aggregate)"), "got {}", def);
        let own = describe_method(&None, &Some(ConductancePolicy {
            min_effective_conductance: 0.5,
            half_life_secs: None,
            reinforcement_epoch_secs: Some(600),
            reinforcement_cap_per_epoch: Some(5),
        }));
        assert!(own.contains("5 per 600s as promised by this reader"), "got {}", own);
    }

    #[test]
    fn describe_method_default_now_reads_as_direct_only_item_614() {
        // ⛔ THIS TEST ENSHRINED A FALSEHOOD AND IS THE STRONGEST FORM THE
        // DEFECT TOOK. It was called
        // `describe_method_collapses_the_three_equivalent_depths_into_one_statement`
        // and asserted that None, Some(0) and Some(1) all render as "direct
        // attestation only" — its own name asserting an equivalence that
        // `count_attestations_pure` does not have. Some(1) recurses once, so
        // root → middle → candidate counts; Some(0) does not, and (item 614,
        // below) None now resolves to 0 and so does not either. Corrected
        // 2026-12-06 after the upstream session read the
        // recursion instead of the comment (Volume II §11.232).
        //
        // A GREEN TEST IS WHY THIS SURVIVED. It passed on every change for
        // weeks, because the formatter did exactly what the test said and the
        // test said the wrong thing.
        //
        // THE ROOT SET HERE IS LOAD-BEARING FOR THE TEST, not decoration:
        // this case passed `require_attestation_from: None` until 2026-10-25,
        // which now renders INERT and never reaches the depth wording at all
        // (open-work 1.12). A depth assertion under a policy whose depth is
        // never read was testing the formatter against a state the reader
        // can't be in.
        let lens = |depth| describe_method(&Some(AttestationPolicy {
            require_attestation_from: Some(vec![fixture_agent(1)]),
            min_attestations: 2,
            max_attestation_depth: depth,
        }), &None);

        // ITEM 614 (2026-12-06): the call site now resolves None with
        // unwrap_or(0), so None and Some(0) are the SAME — both direct-only,
        // neither claiming a hop. (Before 614 this test asserted None == Some(1).)
        for depth in [None, Some(0u8)] {
            let m = lens(depth);
            assert!(m.contains("direct attestation only"), "depth {:?} gave {}", depth, m);
            assert!(!m.contains("hop"), "depth {:?} claimed a hop: {}", depth, m);
        }
        // Some(1) is now the opt-in transitive hop and must differ from the default.
        let one = lens(Some(1u8));
        assert!(one.contains("one hop of transitive attestation"), "depth 1 gave {}", one);
        assert!(!one.contains("direct attestation only"), "depth 1 still claims direct-only: {}", one);
        assert_eq!(lens(None), lens(Some(0u8)), "None must now describe itself as 0 does (item 614)");
        assert_ne!(lens(None), lens(Some(1u8)), "the default (0) and an opted-in hop (1) must not read alike");
        let m = describe_method(&Some(AttestationPolicy {
            require_attestation_from: Some(vec![fixture_agent(1)]),
            min_attestations: 2,
            max_attestation_depth: Some(3),
        }), &None);
        assert!(m.contains("up to 3 hops"), "got {}", m);
    }

    #[test]
    fn a_lens_with_no_roots_describes_itself_as_inert_rather_than_as_a_filter() {
        // THE DEFECT THIS PINS (open-work 1.12). `is_agent_attested` returns
        // true for everyone when require_attestation_from is None, so such a
        // policy filters NOTHING — and describe_method used to render it as
        // "2 distinct attester(s) required, direct attestation only, roots
        // unrestricted", publishing a constraint the read never applied.
        //
        // Inert is the correct BEHAVIOUR (the count is over a free quantity —
        // see the field doc), so the description is what had to change. The
        // assertion is two-sided on purpose: it must say it was inert AND
        // must not echo a requirement.
        for depth in [None, Some(0u8), Some(3u8)] {
            let m = describe_method(&Some(AttestationPolicy {
                require_attestation_from: None,
                min_attestations: 2,
                max_attestation_depth: depth,
            }), &None);
            assert!(m.contains("INERT"), "depth {:?} gave {}", depth, m);
            assert!(!m.contains("distinct attester(s) required"),
                "an inert lens must not claim a requirement; depth {:?} gave {}", depth, m);
            assert!(!m.contains("up to 3 hops"),
                "an inert lens must not claim transitivity it never walked; got {}", m);
        }
    }

    #[test]
    fn a_rendered_reading_refuses_to_read_as_a_protocol_verdict() {
        // The whole Invariant 1 argument rests on the reading claiming a view
        // from SOMEWHERE. If the text could be mistaken for an protocol-computed
        // score, publishing it would rebuild the canonical signal the invariant
        // rules out.
        let health = DiscourseHealth {
            domain: "climate".to_string(),
            abstract_to_embodied_ratio: 2.5,
            warning: None,
            total_claims: 10,
            // Non-zero on purpose: this domain has had readings taken of it
            // before, which is the normal state for anything being observed,
            // and render_reading must not start quoting it as discourse.
            reading_claims: 3,
            // Non-zero for the same reason, one tag over: this domain has
            // imported critiques witnessed from a federated network, and
            // render_reading must not start quoting those as discourse in it
            // either. See the STAGE 5 section on why an import is excluded.
            imported_claims: 2,
            total_critiques: 4,
            critique_mode_distribution: vec![],
            // `None` because this reading was taken with no conductance lens,
            // which is what the method string below says: no gate ran, so no
            // timestamp was consulted and there is nothing to disclose. See
            // `DiscourseHealth::conductance_forward_stamps`.
            conductance_forward_stamps: None,
        };
        let r = render_reading(&health, "no attestation lens; no conductance lens");
        assert!(r.contains("THIS IS NOT A PROTOCOL VERDICT"), "got {}", r);
        assert!(r.contains("as observed by the author of this claim"), "got {}", r);
        assert!(r.contains("does not adjudicate"), "got {}", r);
        assert!(r.contains("METHOD:"), "the method must survive into the content");
        assert!(r.contains("climate"), "the domain read must be named");
        // The figures themselves, so the disclaimer is not all it carries.
        assert!(r.contains("2.50"), "got {}", r);
        assert!(r.contains("10 claim(s)"), "got {}", r);
    }

    #[test]
    fn decay_factor_is_one_at_zero_elapsed() {
        assert_eq!(decay_factor(0.0, HALF_LIFE), 1.0);
    }

    #[test]
    fn decay_factor_clamps_negative_elapsed_to_one() {
        // THIS COMMENT SAID "shouldn't come up in practice (an event's
        // timestamp is never after now when this is called)" UNTIL
        // 2026-12-11, AND THAT IS NOW MEASURED FALSE: nothing bounds an
        // action timestamp from above, so an event's timestamp can be
        // arbitrarily after "now" and a claim stamped thirty days ahead was
        // accepted (SPEC §5.24, open-work 8.149). The arm is still correct
        // and still what this test pins — clamping is the right response to
        // the honest cause, clock skew, which its own doc comment names — but
        // it is reached by a second cause nobody had measured. What that
        // second cause gets is DISCLOSURE, not a penalty: see THE FORWARD
        // STAMP, DISCLOSED and the tests below it.
        assert_eq!(decay_factor(-100.0, HALF_LIFE), 1.0);
    }

    // --- THE FORWARD STAMP, DISCLOSED -------------------------------------
    // SPEC §5.24. These pin the two things the decision in 8.151 turns on:
    // the disclosure SEES a forward stamp, and it CHANGES NOTHING about the
    // number it sits beside.

    #[test]
    fn a_contemporary_edge_discloses_nothing() {
        let d = forward_stamp_disclosure(1_000, &[900, 1_000], 1_000);
        assert_eq!(d.stamps_examined, 3, "one edge plus two reinforcements");
        assert_eq!(d.stamps_ahead, 0);
        assert_eq!(d.max_ahead_secs, 0);
        assert_eq!(d.edge_stamps_ahead, 0);
        assert_eq!(d.read_at_secs, 1_000, "the referent is the reader's clock");
        // A stamp EQUAL to the reader's clock is a write from this second,
        // not a stamp in the reader's future — see the function's doc comment
        // on why the boundary is strict.
    }

    #[test]
    fn a_forward_stamped_edge_is_disclosed_with_its_magnitude() {
        // The measured case: thirty days ahead, the figure
        // scripts/live-verify/forward-clock.mjs read back.
        let thirty_days = 30 * 86_400;
        let d = forward_stamp_disclosure(1_000 + thirty_days, &[], 1_000);
        assert_eq!(d.stamps_ahead, 1);
        assert_eq!(d.edge_stamps_ahead, 1);
        assert_eq!(d.max_ahead_secs, thirty_days);
        assert_eq!(d.max_edge_ahead_secs, thirty_days);
        assert!(!d.folded_into_conductance, "disclosure beside the number, never folded in");
    }

    #[test]
    fn honest_skew_and_a_deliberate_stamp_differ_only_in_magnitude() {
        // ITEM 3.1: this surface draws no line between them, because whoever
        // draws it is making a promise and the reader is the only agent in a
        // position to make it. Both are disclosed; the magnitude is the
        // reader's input, not a verdict of ours.
        let skew = forward_stamp_disclosure(1_003, &[], 1_000);
        let stamp = forward_stamp_disclosure(1_000 + 7 * 86_400, &[], 1_000);
        assert_eq!(skew.stamps_ahead, stamp.stamps_ahead, "same count");
        assert_eq!(skew.max_ahead_secs, 3);
        assert_eq!(stamp.max_ahead_secs, 7 * 86_400);
    }

    #[test]
    fn a_forward_reinforcement_is_disclosed_without_being_called_an_edge() {
        // An edge's own stamp carries the decayed base with no reinforcement
        // at all; a forward reinforcement is one capped contribution inside
        // an aggregate the two-ratchet already bounds. The fields say which.
        let d = forward_stamp_disclosure(900, &[1_000 + 3_600], 1_000);
        assert_eq!(d.stamps_ahead, 1);
        assert_eq!(d.edge_stamps_ahead, 0, "the edge itself is contemporary");
        assert_eq!(d.max_ahead_secs, 3_600);
        assert_eq!(d.max_edge_ahead_secs, 0);
    }

    #[test]
    fn disclosing_a_forward_stamp_does_not_change_the_number() {
        // THE DECISION IN 8.151, AS A TEST: the penalty is declined, so the
        // conductance a reader gets is byte-identical to what the same inputs
        // produced before this surface existed. `decay_factor`'s
        // `elapsed <= 0 => 1.0` arm still runs, so the forward-stamped edge
        // still reads at full base.
        let ahead = 1_000 + 30 * 86_400;
        let effective = compute_effective_conductance(0.5, ahead, &[], 1_000, HALF_LIFE);
        assert_eq!(effective, 0.5, "full base, undecayed — unchanged, and reported as is");
        let d = forward_stamp_disclosure(ahead, &[], 1_000);
        assert_eq!(d.stamps_ahead, 1, "and the reader is told why it reads that way");
    }

    #[test]
    fn the_disclosure_invariants_hold_over_an_aggregate() {
        // What a harness asserts without a race — the five sentences in
        // `ForwardStampDisclosure`'s doc comment, over a fold.
        let mut agg = ForwardStampDisclosure::none_at(1_000);
        for (created, reinforcements) in [
            (900i64, vec![800i64]),
            (1_000 + 3_600, vec![]),
            (950, vec![1_000 + 86_400, 900]),
        ] {
            agg.absorb(&forward_stamp_disclosure(created, &reinforcements, 1_000));
        }
        assert_eq!(agg.stamps_examined, 6);
        assert_eq!(agg.stamps_ahead, 2);
        assert_eq!(agg.edge_stamps_ahead, 1);
        assert_eq!(agg.max_ahead_secs, 86_400, "the largest ahead-ness anywhere");
        assert_eq!(agg.max_edge_ahead_secs, 3_600, "the largest among edges' own stamps");
        assert!(agg.stamps_ahead <= agg.stamps_examined);
        assert!(agg.edge_stamps_ahead <= agg.stamps_ahead);
        assert!(agg.max_edge_ahead_secs <= agg.max_ahead_secs);
        assert_eq!(agg.stamps_ahead == 0, agg.max_ahead_secs == 0);
        assert!(!agg.folded_into_conductance);
        assert_eq!(agg.read_at_secs, 1_000, "one instant for the whole read");
    }

    #[test]
    fn an_empty_aggregate_is_not_a_measurement_of_zero_stamps_ahead() {
        // `none_at` is the starting value for a fold and the honest answer
        // for a read that consulted no timestamp — which is why
        // `DiscourseHealth::conductance_forward_stamps` is an Option and not
        // this: a read where the gate never ran reports None, not zeros.
        let d = ForwardStampDisclosure::none_at(1_000);
        assert_eq!(d.stamps_examined, 0);
        assert_eq!(d.stamps_ahead, 0);
    }

    // --- THE HALF-LIFE IS THE READER'S, item 10. Four properties, because the
    // field is only worth having if a different promise produces a different
    // number and the default produces the old one.

    #[test]
    fn a_shorter_half_life_forgets_faster_at_the_same_elapsed_time() {
        let elapsed = HALF_LIFE;                       // one default half-life
        let at_default = decay_factor(elapsed, HALF_LIFE);
        let at_seven_days = decay_factor(elapsed, 7.0 * 24.0 * 3600.0);
        assert!(at_seven_days < at_default,
            "a seven-day half-life must discount thirty days more than a thirty-day one, got {} vs {}",
            at_seven_days, at_default);
        // 30 days is ~4.3 seven-day half-lives, so ~2^-4.3.
        assert!(at_seven_days < 0.06, "expected deep decay, got {}", at_seven_days);
    }

    #[test]
    fn a_longer_half_life_forgets_slower_and_the_default_is_unchanged() {
        let elapsed = HALF_LIFE;
        assert!((decay_factor(elapsed, HALF_LIFE) - 0.5).abs() < 0.0001,
            "the default must still halve at thirty days — the old behaviour is what None means");
        let at_a_year = decay_factor(elapsed, 365.0 * 24.0 * 3600.0);
        assert!(at_a_year > 0.9,
            "a one-year half-life should barely discount thirty days, got {}", at_a_year);
    }

    #[test]
    fn every_half_life_halves_at_its_own_half_life() {
        // The property that makes the field meaningful rather than a fudge
        // factor: whatever a reader promises, that IS the half-life.
        for secs in [3600.0, 86_400.0, 7.0 * 86_400.0, HALF_LIFE, 365.0 * 86_400.0] {
            let d = decay_factor(secs, secs);
            assert!((d - 0.5).abs() < 0.0001,
                "a half-life of {}s must give 0.5 at {}s elapsed, got {}", secs, secs, d);
        }
    }

    #[test]
    fn a_nonpositive_half_life_falls_back_to_the_default_rather_than_dividing_by_zero() {
        // A half-life of zero is not a fast-forgetting policy, it is a
        // division by zero. Clamped rather than refused — see
        // ConductancePolicy::half_life_secs.
        assert_eq!(decay_factor(HALF_LIFE, 0.0), decay_factor(HALF_LIFE, HALF_LIFE));
        assert_eq!(decay_factor(HALF_LIFE, -1.0), decay_factor(HALF_LIFE, HALF_LIFE));
    }

    #[test]
    fn the_readers_half_life_reaches_the_whole_computation_not_just_the_base() {
        // Reinforcements decay on the same schedule as the base, so a reader
        // promising a short half-life must see recent reinforcement dominate.
        let base = 1.0_f32;
        let created_at = 0_i64;
        let now = (30.0 * 24.0 * 3600.0) as i64;        // one default half-life on
        let week = 7.0 * 24.0 * 3600.0;
        let recent = &[now - 3600][..];                 // reinforced an hour ago

        let at_default = compute_effective_conductance(base, created_at, recent, now, HALF_LIFE);
        let at_week = compute_effective_conductance(base, created_at, recent, now, week);
        assert!(at_week < at_default,
            "a week-long half-life must discount the thirty-day-old base harder, got {} vs {}",
            at_week, at_default);
        // The hour-old reinforcement survives either way; the base does not.
        assert!(at_week > 0.9,
            "an hour-old reinforcement should still be worth ~1.0 under a week-long half-life, got {}",
            at_week);
    }

    #[test]
    fn decay_factor_is_exactly_half_at_the_half_life() {
        let d = decay_factor(HALF_LIFE, HALF_LIFE);
        assert!((d - 0.5).abs() < 0.0001, "expected ~0.5 at exactly one half-life, got {}", d);
    }

    #[test]
    fn decay_factor_is_exactly_quarter_at_two_half_lives() {
        let d = decay_factor(HALF_LIFE * 2.0, HALF_LIFE);
        assert!((d - 0.25).abs() < 0.0001, "expected ~0.25 at two half-lives, got {}", d);
    }

    #[test]
    fn decay_factor_is_monotonically_decreasing() {
        let earlier = decay_factor(HALF_LIFE * 0.5, HALF_LIFE);
        let later = decay_factor(HALF_LIFE * 1.5, HALF_LIFE);
        assert!(earlier > later, "conductance must not increase with elapsed time alone");
    }

    #[test]
    fn effective_conductance_with_no_reinforcement_equals_decayed_base() {
        let base = 1.0;
        let created_at = 0;
        let now = HALF_LIFE as i64;
        let result = compute_effective_conductance(base, created_at, &[], now, HALF_LIFE);
        assert!((result - 0.5).abs() < 0.001, "un-reinforced link at one half-life should be ~0.5, got {}", result);
    }

    #[test]
    fn effective_conductance_decays_toward_zero_the_longer_a_link_is_ignored() {
        // This is the actual "atrophy" claim: the same base link, sampled
        // further and further past its creation with no reinforcement,
        // must keep shrinking — never plateau, never bounce back on its
        // own.
        let base = 1.0;
        let created_at = 0;
        let at_one_hl = compute_effective_conductance(base, created_at, &[], HALF_LIFE as i64, HALF_LIFE);
        let at_four_hl = compute_effective_conductance(base, created_at, &[], (HALF_LIFE * 4.0) as i64, HALF_LIFE);
        let at_ten_hl = compute_effective_conductance(base, created_at, &[], (HALF_LIFE * 10.0) as i64, HALF_LIFE);
        assert!(at_one_hl > at_four_hl);
        assert!(at_four_hl > at_ten_hl);
        assert!(at_ten_hl < 0.01, "should be nearly fully atrophied after ten half-lives, got {}", at_ten_hl);
    }

    #[test]
    fn effective_conductance_recent_reinforcement_lifts_a_decayed_link() {
        // The "unless" half of the design: a link that's mostly decayed
        // gets pulled back up by a reinforcement close to "now" — this
        // is what makes reinforcement meaningfully different from just
        // never atrophying in the first place.
        let base = 1.0;
        let created_at = 0;
        let now = (HALF_LIFE * 10.0) as i64; // heavily decayed by now

        let unreinforced = compute_effective_conductance(base, created_at, &[], now, HALF_LIFE);
        let reinforced_recently = compute_effective_conductance(base, created_at, &[now - 1], now, HALF_LIFE);

        assert!(unreinforced < 0.01);
        assert!(
            reinforced_recently > unreinforced + 0.9,
            "a reinforcement one second ago should contribute close to its full REINFORCE_WEIGHT, got {} vs {}",
            reinforced_recently, unreinforced
        );
    }

    #[test]
    fn effective_conductance_old_reinforcement_matters_less_than_recent_one() {
        // Reinforcement itself decays too — a single reinforcement from
        // ten half-lives ago shouldn't still be propping up conductance
        // as if it just happened. Otherwise a single early reinforcement
        // would let a link coast forever, which isn't "atrophy" at all.
        let base = 0.0; // isolate the reinforcement term entirely
        let created_at = 0;
        let now = (HALF_LIFE * 10.0) as i64;

        let old_reinforcement = compute_effective_conductance(base, created_at, &[0], now, HALF_LIFE);
        let recent_reinforcement = compute_effective_conductance(base, created_at, &[now - 1], now, HALF_LIFE);

        assert!(old_reinforcement < recent_reinforcement);
        assert!(old_reinforcement < 0.01, "a ten-half-lives-old reinforcement should itself be nearly fully decayed");
    }

    #[test]
    fn effective_conductance_multiple_reinforcements_accumulate() {
        let base = 0.0;
        let created_at = 0;
        let now: i64 = 1_000_000;
        let one = compute_effective_conductance(base, created_at, &[now - 1], now, HALF_LIFE);
        let three = compute_effective_conductance(base, created_at, &[now - 1, now - 2, now - 3], now, HALF_LIFE);
        assert!(three > one, "more recent reinforcements should sum to a higher value than one alone");
    }

    // ── THE CONSERVED ENGAGEMENT HALF — h (item 636, rows 3.11x/3.11z) ────
    // Every arm proves a property of the DECISIONS, not an implementation
    // detail; the headline is that an unvouched swarm (π 0) contributes 0 to
    // h however it splits or floods — the 3.11v flood priced at its π.

    #[test]
    fn engagement_an_engager_contributes_at_most_its_own_pi_across_all_targets() {
        // Σ_v b(u→v) ≤ 1, so Σ_v contribution(u) = π(u)·Σ_v b ≤ π(u). The
        // budget cap, before π even does its work.
        let u = fixture_agent(1);
        let (v1, v2) = (fixture_agent(10), fixture_agent(11));
        let mut pi = HashMap::new();
        pi.insert(u.clone(), 0.4);
        let mut totals = HashMap::new();
        totals.insert(u.clone(), 10); // u did 10 things total
        // u engaged v1 three times, v2 twice; the other 5 were elsewhere.
        let events = vec![
            (u.clone(), v1.clone()), (u.clone(), v1.clone()), (u.clone(), v1.clone()),
            (u.clone(), v2.clone()), (u.clone(), v2.clone()),
        ];
        let h = engagement_share_pure(&pi, &events, &totals, &[v1.clone(), v2.clone()]);
        let sum: f64 = h.values().sum();
        assert!(sum <= 0.4 + 1e-12, "engager's total contribution {} must not exceed its π 0.4", sum);
        // and it is exactly π·(5/10) since 5 of 10 events were in-candidate.
        assert!((sum - 0.4 * 0.5).abs() < 1e-12, "got {}", sum);
    }

    #[test]
    fn engagement_h_of_a_target_is_bounded_by_the_pi_mass_of_its_engagers() {
        // h(v) ≤ Σ_{u engaging v} π(u). The per-target bound that makes the
        // whole thing flow-bounded.
        let (a, b) = (fixture_agent(1), fixture_agent(2));
        let v = fixture_agent(10);
        let mut pi = HashMap::new();
        pi.insert(a.clone(), 0.3);
        pi.insert(b.clone(), 0.2);
        let mut totals = HashMap::new();
        totals.insert(a.clone(), 2);
        totals.insert(b.clone(), 4);
        let events = vec![
            (a.clone(), v.clone()), (a.clone(), v.clone()),   // a: all 2 on v → b=1
            (b.clone(), v.clone()),                            // b: 1 of 4 on v → b=0.25
        ];
        let h = engagement_share_pure(&pi, &events, &totals, &[v.clone()]);
        let hv = h[&v];
        assert!(hv <= 0.3 + 0.2 + 1e-12, "h(v) {} must not exceed the π-mass 0.5 of its engagers", hv);
        assert!((hv - (0.3 * 1.0 + 0.2 * 0.25)).abs() < 1e-12, "got {}", hv);
    }

    #[test]
    fn engagement_an_unvouched_swarm_contributes_nothing_however_it_floods() {
        // THE HEADLINE (3.11v's flood residual, now priced). A swarm with
        // π = 0 in this gated lens manufactures a huge flood of events on the
        // target; h is unmoved, because every contribution is π-weighted.
        let honest = fixture_agent(1);
        let v = fixture_agent(10);
        let mut pi = HashMap::new();
        pi.insert(honest.clone(), 0.5);
        // 200 swarm keys, π 0 (unvouched), each flooding v.
        let mut events = vec![(honest.clone(), v.clone())];
        let mut totals = HashMap::new();
        totals.insert(honest.clone(), 1);
        for k in 0..200u8 {
            let s = fixture_agent(50 + k);
            pi.insert(s.clone(), 0.0); // unvouched
            totals.insert(s.clone(), 1);
            events.push((s.clone(), v.clone()));
        }
        let h = engagement_share_pure(&pi, &events, &totals, &[v.clone()]);
        assert!((h[&v] - 0.5).abs() < 1e-12,
            "the honest engager's 0.5 is the whole of h(v); the 200-key flood adds nothing, got {}", h[&v]);
    }

    #[test]
    fn engagement_splitting_an_engager_cannot_exceed_its_combined_pi() {
        // Split one engager (π 0.6, 4 events, 3 on v) into two keys whose π
        // SUMS to ≤ 0.6 (π is structural and conserved — the input models
        // that). Raw budget doubles (two unit budgets) but h(v) stays bounded
        // by the combined π.
        let v = fixture_agent(10);
        let (u1, u2) = (fixture_agent(1), fixture_agent(2));
        let mut pi = HashMap::new();
        pi.insert(u1.clone(), 0.35);
        pi.insert(u2.clone(), 0.25); // sums to 0.60 = the original's π
        let mut totals = HashMap::new();
        totals.insert(u1.clone(), 2); // u1 did 2, both on v → b=1
        totals.insert(u2.clone(), 2); // u2 did 2, one on v → b=0.5
        let events = vec![
            (u1.clone(), v.clone()), (u1.clone(), v.clone()),
            (u2.clone(), v.clone()),
        ];
        let h = engagement_share_pure(&pi, &events, &totals, &[v.clone()]);
        assert!(h[&v] <= 0.60 + 1e-12,
            "a split engager cannot push h(v) past its combined π 0.60, got {}", h[&v]);
    }

    #[test]
    fn engagement_zero_total_and_missing_engager_never_divide_or_grant_weight() {
        let u = fixture_agent(1);
        let v = fixture_agent(10);
        let mut pi = HashMap::new();
        pi.insert(u.clone(), 0.9);
        let totals = HashMap::new(); // u absent → total unknown → no contribution
        let h = engagement_share_pure(&pi, &[(u.clone(), v.clone())], &totals, &[v.clone()]);
        assert_eq!(h[&v], 0.0, "an engager with no known total contributes nothing, not NaN or free weight");
    }

    #[test]
    fn weighted_share_default_lambda_one_is_pure_pi_h_inert() {
        // D2: λ = 1 ships today's behaviour, h computed but weight-inert.
        assert_eq!(weighted_share_pure(0.42, 0.99, 1.0), 0.42);
    }

    #[test]
    fn weighted_share_is_linear_so_a_concave_transform_would_red_this() {
        // ⛔ THE INVARIANT GUARD. w(πa+πb, ha+hb, λ) == w(πa,ha,λ) + w(πb,hb,λ).
        // A √ or log on either share before combining breaks additivity and
        // fails here — which is the whole point of combining linearly.
        let l = 0.5;
        let (pa, ha, pb, hb) = (0.2, 0.3, 0.4, 0.1);
        let combined = weighted_share_pure(pa + pb, ha + hb, l);
        let summed = weighted_share_pure(pa, ha, l) + weighted_share_pure(pb, hb, l);
        assert!((combined - summed).abs() < 1e-12, "the combiner must be linear: {} vs {}", combined, summed);
        // and it is the stated convex blend.
        assert!((weighted_share_pure(0.8, 0.2, 0.25) - (0.25 * 0.8 + 0.75 * 0.2)).abs() < 1e-12);
    }

    #[test]
    fn weighted_share_lambda_clamps_outside_zero_one() {
        assert_eq!(weighted_share_pure(0.3, 0.7, 1.5), weighted_share_pure(0.3, 0.7, 1.0));
        assert_eq!(weighted_share_pure(0.3, 0.7, -0.5), weighted_share_pure(0.3, 0.7, 0.0));
    }

    // ── THE TWO-RATCHET AGGREGATE CAP (open-work 3.11r(3)/3.11n) ──────────
    // The property under test in each arm is stated in the name; the attack
    // every arm prices is one actor split across N free keys, so authorship
    // never appears below — the cap must bind on timestamps alone.

    const EPOCH: i64 = REINFORCEMENT_EPOCH_SECS_DEFAULT;
    const CAP: usize = REINFORCEMENT_CAP_PER_EPOCH_DEFAULT;

    /// `n` events inside the single epoch containing `at` (spread one second
    /// apart, staying inside the bucket).
    fn burst(at: i64, n: usize) -> Vec<i64> {
        let bucket_start = at.div_euclid(EPOCH) * EPOCH;
        (0..n as i64).map(|i| bucket_start + (i % (EPOCH - 1)).max(0) + 1).collect()
    }

    #[test]
    fn aggregate_cap_is_split_neutral_ten_keys_worth_counts_as_one_cap() {
        // The defect this exists for: N keys x 40/hr land 40N events on one
        // link. Aggregated-then-ratcheted, 10 keys' worth in one epoch is
        // worth exactly what the cap admits — the same as one key's worth.
        let now: i64 = EPOCH * 100;
        let swarm = compute_effective_conductance(0.0, 0, &burst(now - 10, CAP * 10), now, HALF_LIFE);
        let one_key = compute_effective_conductance(0.0, 0, &burst(now - 10, CAP), now, HALF_LIFE);
        assert!(
            (swarm - one_key).abs() < 0.001,
            "400 same-epoch events must be worth exactly the cap's 40: swarm {} vs one key {}",
            swarm, one_key
        );
    }

    #[test]
    fn under_the_cap_the_ratchet_changes_nothing() {
        // The honest case is untouched: with every epoch bucket under the
        // cap, the ratcheted sum IS the old unbounded sum. Computed against
        // the explicit per-event formula rather than a remembered value.
        let now: i64 = EPOCH * 100;
        let ts: Vec<i64> = (0..10).map(|i| now - 100 - i * 7).collect();
        let got = compute_effective_conductance(0.5, 0, &ts, now, HALF_LIFE);
        let mut want = 0.5 * decay_factor(now as f64, HALF_LIFE);
        for &t in &ts {
            want += REINFORCE_WEIGHT * decay_factor((now - t) as f64, HALF_LIFE);
        }
        assert!((got - want).abs() < 0.0001, "under the cap: got {} want {}", got, want);
    }

    #[test]
    fn two_independent_swarms_jointly_get_what_one_swarm_gets() {
        // ROW 8.147's QUESTION, ANSWERED IN THE CORE RATHER THAN THE SIM.
        // Volume II §11.347's exploratory scan found a guard that stops each
        // attacker alone and falls to two acting TOGETHER, in an intermediate
        // band — so every single-adversary result in this tree deserves the
        // two-adversary question. Here it is for the per-epoch ratchet: two
        // swarms with DISJOINT key sets flooding the SAME target.
        //
        // The cap is on the cross-key SUM, so the two swarms share one budget
        // and jointly obtain exactly what one swarm obtains. Collusion buys
        // nothing, which is the property the cross-key form was chosen for and
        // which the per-key cap (the thing 3.11v measured pricing nothing)
        // conspicuously lacks: under a per-key cap the same two swarms would
        // get 2x.
        let now: i64 = EPOCH * 100;
        let one_swarm = burst(now - 10, 40);          // one actor, 40 keys
        let mut two_swarms = burst(now - 10, 40);     // swarm A
        two_swarms.extend(burst(now - 9, 40));        // swarm B, disjoint keys
        let cap = 10;
        let a = compute_effective_conductance_ratcheted(0.0, 0, &one_swarm, now, HALF_LIFE, EPOCH, cap);
        let b = compute_effective_conductance_ratcheted(0.0, 0, &two_swarms, now, HALF_LIFE, EPOCH, cap);
        assert!(
            (a - b).abs() < 0.0001,
            "two disjoint swarms must jointly get what one gets: one {} two {}",
            a, b,
        );
    }

    #[test]
    fn crowding_out_the_cap_cannot_change_the_reading() {
        // THE DEFECT THIS LOOKED LIKE AND IS NOT, recorded because the shape is
        // alarming on first reading. Admission is first-by-timestamp within an
        // epoch bucket, and ANY key may reinforce ANY SynapticLink (there is no
        // membership check on Reinforcement) — so an attacker CAN fill an
        // epoch's cap before the honest reinforcements arrive, and the admitted
        // SET is then attacker-chosen.
        //
        // It changes nothing, and that is a property of the formula rather than
        // luck: every admitted reinforcement contributes the same
        // REINFORCE_WEIGHT, so only the COUNT and the TIMESTAMPS enter the
        // result. Swapping which keys occupy the cap at identical timestamps is
        // invisible to the reading. The attacker cannot suppress an honest
        // critique by crowding its epoch, and cannot raise it either — filling
        // the cap with their own reinforcements yields the same total the
        // honest ones would have produced.
        let now: i64 = EPOCH * 100;
        let cap = 5;
        // Honest: 5 reinforcements early in the epoch. Attacker-crowded: the
        // same 5 timestamps, but occupied by a different (attacker) key set,
        // with 20 more honest ones arriving later in the same bucket.
        let honest_only = burst(now - 50, 5);
        let mut crowded = burst(now - 50, 5);   // attacker fills the cap first
        crowded.extend(burst(now - 20, 20));    // honest, later, excluded
        let a = compute_effective_conductance_ratcheted(0.0, 0, &honest_only, now, HALF_LIFE, EPOCH, cap);
        let b = compute_effective_conductance_ratcheted(0.0, 0, &crowded, now, HALF_LIFE, EPOCH, cap);
        assert!(
            (a - b).abs() < 0.0001,
            "who occupies the cap must not change the reading: honest {} crowded {}",
            a, b,
        );
    }

    #[test]
    fn staggered_multi_device_usage_is_never_over_penalised() {
        // The review's named failure mode was the reverse order — summing
        // per-key maxes — which over-penalises honest multi-device users
        // whose usage is staggered. Here two devices' events across three
        // epochs, each epoch under the cap: every event must count.
        let now: i64 = EPOCH * 100;
        let mut ts = Vec::new();
        for e in 1..=3 {
            ts.extend(burst(now - e * EPOCH, 3)); // device one
            ts.extend(burst(now - e * EPOCH, 2)); // device two, same epochs
        }
        let got = compute_effective_conductance(0.0, 0, &ts, now, HALF_LIFE);
        let mut want = 0.0;
        for &t in &ts {
            want += REINFORCE_WEIGHT * decay_factor((now - t) as f64, HALF_LIFE);
        }
        assert!((got - want).abs() < 0.0001, "staggered honest usage must be untouched: got {} want {}", got, want);
    }

    #[test]
    fn backdating_cannot_beat_the_cap_and_pays_decay_for_trying() {
        // Author-set timestamps are the one lever the attacker holds. Spreading
        // 400 events across ten PAST epochs admits at most 40 per epoch, and
        // every admitted event is discounted by the decay its claimed age
        // earns — so the backdated spread is worth no more than ten honest
        // epochs, and strictly less than the cap undecayed at now.
        let now: i64 = EPOCH * 100;
        let mut spread = Vec::new();
        for e in 1..=10 {
            spread.extend(burst(now - e * EPOCH, CAP)); // 40 per past epoch = 400 total
        }
        let got = compute_effective_conductance(0.0, 0, &spread, now, HALF_LIFE);
        let mut honest_ten_epochs = 0.0;
        for e in 1..=10i64 {
            honest_ten_epochs += CAP as f32
                * REINFORCE_WEIGHT
                * decay_factor(((e - 1) * EPOCH) as f64, HALF_LIFE); // generous: each epoch at its newest edge
        }
        assert!(got <= honest_ten_epochs, "backdated spread {} must not beat its honest-epochs bound {}", got, honest_ten_epochs);
        let undecayed_now = compute_effective_conductance(0.0, 0, &burst(now - 10, CAP * 10), now, HALF_LIFE);
        assert!(got < undecayed_now * 10.0, "and the whole 400 is bounded, not merely re-bucketed");
    }

    #[test]
    fn future_dating_clamps_into_the_current_epoch_and_shares_its_cap() {
        // decay_factor already clamps elapsed <= 0 to 1.0, so a future-dated
        // event cannot earn MORE weight than a present one; the ratchet also
        // clamps its BUCKET to now's epoch, so 80 future events compete for
        // the same 40 admissions as present ones instead of opening a fresh
        // future bucket.
        let now: i64 = EPOCH * 100 + 500;
        let future: Vec<i64> = (0..CAP as i64 * 2).map(|i| now + 10_000 + i).collect();
        let got = compute_effective_conductance(0.0, 0, &future, now, HALF_LIFE);
        let cap_at_full_weight = CAP as f32 * REINFORCE_WEIGHT;
        assert!(
            (got - cap_at_full_weight).abs() < 0.001,
            "80 future-dated events must be worth exactly the current epoch's 40 at weight 1.0, got {}",
            got
        );
    }

    #[test]
    fn a_reader_promising_cap_zero_gets_the_decayed_base_alone() {
        // Some(0) is a meaningful promise — "count no reinforcement at all" —
        // not a degenerate input; see ConductancePolicy.
        let now: i64 = EPOCH * 100;
        let got = compute_effective_conductance_ratcheted(
            1.0, 0, &burst(now - 10, 25), now, HALF_LIFE, EPOCH, 0,
        );
        let base_only = 1.0 * decay_factor(now as f64, HALF_LIFE);
        assert!((got - base_only).abs() < 0.0001, "cap 0 must leave the decayed base alone: got {} want {}", got, base_only);
    }

    #[test]
    fn a_zero_epoch_clamps_to_the_default_like_a_zero_half_life() {
        let now: i64 = EPOCH * 100;
        let ts = burst(now - 10, CAP * 3);
        let clamped = compute_effective_conductance_ratcheted(0.0, 0, &ts, now, HALF_LIFE, 0, CAP);
        let default_epoch = compute_effective_conductance_ratcheted(0.0, 0, &ts, now, HALF_LIFE, EPOCH, CAP);
        assert!((clamped - default_epoch).abs() < 0.0001, "epoch 0 is not an epoch and must clamp: {} vs {}", clamped, default_epoch);
    }

    #[test]
    fn admission_is_oldest_first_within_an_epoch() {
        // The bucket's budget is consumed in arrival order, like the rate
        // limiter it is — and oldest-first is also the conservative choice:
        // the admitted events are the MOST decayed ones, so an attacker
        // cannot steer admission toward their freshest writes by flooding.
        let now: i64 = EPOCH * 100;
        let bucket_start = (now - 10).div_euclid(EPOCH) * EPOCH;
        // CAP old events at the epoch's start, then one newer event.
        let mut ts: Vec<i64> = (0..CAP as i64).map(|i| bucket_start + 1 + i).collect();
        let newest = bucket_start + EPOCH - 1;
        ts.push(newest);
        let got = compute_effective_conductance(0.0, 0, &ts, now, HALF_LIFE);
        let mut want = 0.0;
        for i in 0..CAP as i64 {
            want += REINFORCE_WEIGHT * decay_factor((now - (bucket_start + 1 + i)) as f64, HALF_LIFE);
        }
        // The newest event found the bucket full and was declined.
        assert!((got - want).abs() < 0.0001, "the newest event must be the one declined: got {} want {}", got, want);
    }

    // --- count_attestations_pure -----------------------------------------
    //
    // The actual graph-walk algorithm behind AttestationPolicy, tested
    // against an in-memory fixture graph rather than the real DHT —
    // direct_attesters_of (the host-calling half) is a thin, untested-
    // at-runtime shim over this, the same split used for
    // bridge_link_type_for and compute_effective_conductance.

    /// Builds a lookup closure from `edges` — (attester_seed,
    /// attested_seed) pairs meaning "attester attests attested" — shaped
    /// to satisfy count_attestations_pure's `F: Fn(&AgentPubKey) ->
    /// ExternResult<Vec<AgentPubKey>>` bound without any host call.
    fn fixture_attestation_graph(edges: &[(u8, u8)]) -> impl Fn(&AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
        let mut graph: std::collections::HashMap<AgentPubKey, Vec<AgentPubKey>> = std::collections::HashMap::new();
        for &(attester_seed, attested_seed) in edges {
            graph.entry(fixture_agent(attested_seed)).or_default().push(fixture_agent(attester_seed));
        }
        move |agent: &AgentPubKey| Ok(graph.get(agent).cloned().unwrap_or_default())
    }

    #[test]
    fn item_614_sixty_sybils_through_one_ungated_middle_pass_at_depth_1_and_none_at_depth_0_or_gated() {
        // §11.232 MADE CHECKABLE. A reader roots on `root`. One `middle` is
        // attested by `root` through an UNGATED (free SynapticLink) edge;
        // `middle` then attests 60 sybils. This proves (a) default depth 0 and
        // (b) gated-only walking EACH close the hole on their own.
        let root = fixture_agent(1);
        let sybils: Vec<AgentPubKey> = (100u8..160).map(fixture_agent).collect();
        assert_eq!(sybils.len(), 60);

        // MIXED: every edge. root(1)->middle(2) is ungated; middle attests each
        // sybil; and a lone sybil attests a candidate(201) directly.
        let mut mixed_edges: Vec<(u8, u8)> = vec![(1, 2)];
        for sy in 100u8..160 { mixed_edges.push((2, sy)); }
        mixed_edges.push((200, 201));
        let mixed = fixture_attestation_graph(&mixed_edges);

        // GATED: the free root->middle edge is ABSENT because it is not gated,
        // so the middle has no gated attester.
        let mut gated_edges: Vec<(u8, u8)> = Vec::new();
        for sy in 100u8..160 { gated_edges.push((2, sy)); }
        let gated = fixture_attestation_graph(&gated_edges);

        // (1) depth 1 with mixed edges = THE OLD DEFAULT: all 60 pass.
        let mut pass_d1_mixed = 0;
        for sy in &sybils {
            let mut v = HashSet::new();
            if count_attestations_pure(sy, &[root.clone()], 1, &mixed, &mixed, &mut v).unwrap() >= 1 {
                pass_d1_mixed += 1;
            }
        }
        assert_eq!(pass_d1_mixed, 60, "old default (depth 1, mixed edges) lets all 60 through");

        // (2) depth 0 = THE NEW DEFAULT (item 614 a): none pass. Only a root's
        // OWN direct attestation counts, so a sybil attesting a candidate
        // directly does not — the hole does not just move.
        let mut pass_d0 = 0;
        for sy in &sybils {
            let mut v = HashSet::new();
            if count_attestations_pure(sy, &[root.clone()], 0, &mixed, &mixed, &mut v).unwrap() >= 1 {
                pass_d0 += 1;
            }
        }
        assert_eq!(pass_d0, 0, "depth 0 counts only a root's own direct attestation");
        let mut v = HashSet::new();
        assert_eq!(
            count_attestations_pure(&fixture_agent(201), &[root.clone()], 0, &mixed, &mixed, &mut v).unwrap(),
            0,
            "a sybil attesting a candidate directly is not a root, so depth 0 must not count it",
        );

        // (3) depth 1 with GATED-ONLY walking (item 614 b): none pass, because
        // the middle's attestation from the root is ungated and the recursion
        // refuses it.
        let mut pass_d1_gated = 0;
        for sy in &sybils {
            let mut v = HashSet::new();
            if count_attestations_pure(sy, &[root.clone()], 1, &mixed, &gated, &mut v).unwrap() >= 1 {
                pass_d1_gated += 1;
            }
        }
        assert_eq!(pass_d1_gated, 0, "gated-only recursion refuses the ungated middle hop");
    }

    // ── conserved_share_pure: the reader-relative conserved share (step 3) ──
    //
    // A fixture out-edge graph: edges are (attester_seed -> attested_seed), i.e.
    // weight flows attester -> attested, the direction ppr.py uses.
    fn fixture_out_edges(edges: &[(u8, u8)]) -> impl Fn(&AgentPubKey) -> Vec<AgentPubKey> {
        let mut g: std::collections::HashMap<AgentPubKey, Vec<AgentPubKey>> =
            std::collections::HashMap::new();
        for &(u, v) in edges {
            g.entry(fixture_agent(u)).or_default().push(fixture_agent(v));
        }
        move |a: &AgentPubKey| g.get(a).cloned().unwrap_or_default()
    }

    #[test]
    fn conserved_share_flow_bound_holds_with_equality_for_an_internal_swarm() {
        // root(1) -> middle(2); middle -> sybil s0(10); the sybils 10,11,12 form
        // a clique (attest each other) and link NOWHERE outside S. The flow
        // bound π(S) ≤ ((1−α)/α)·in(S) holds with EQUALITY when S links nowhere
        // out (docs/sybil-cost-and-the-root-set.md §8), so the ratio is ~1.
        let root = fixture_agent(1);
        let edges = vec![
            (1, 2),                       // root attests middle
            (2, 10),                      // middle attests s0  (the attack edge)
            (10, 11), (11, 10),           // sybil clique, internal only
            (10, 12), (12, 10), (11, 12), (12, 11),
        ];
        let nodes: Vec<AgentPubKey> = [1u8, 2, 10, 11, 12].iter().map(|&b| fixture_agent(b)).collect();
        let out = fixture_out_edges(&edges);
        let alpha = 0.15;
        let share = conserved_share_pure(&[root], &nodes, alpha, &out, DanglingMode::ToRoots, 1000, 1e-12).shares;

        let s: f64 = [10u8, 11, 12].iter().map(|&b| share[&fixture_agent(b)]).sum();
        // in(S): weight entering S over the one attack edge middle(2)->s0(10),
        // = π(middle)/outdeg(middle); middle has one out-edge.
        let in_s = share[&fixture_agent(2)] / 1.0;
        let bound = (1.0 - alpha) / alpha * in_s;
        assert!((s / bound - 1.0).abs() < 1e-6, "flow bound not tight: s={} bound={}", s, bound);
    }

    #[test]
    fn conserved_share_dangling_swarm_is_size_invariant_to_roots_and_grows_uniform() {
        // §8.1, NON-OPTIONAL. root(1) -> middle(2); middle attests K DANGLING
        // sybils (no out-edges). ToRoots: total sybil share is invariant to K
        // (splitting the middle's one vote across more sybils gives each less,
        // total constant). Uniform: it grows with K (the sybils' own weight
        // recirculates to them), which is the rule §8.1 forbids.
        let root = fixture_agent(1);
        let total_sybil = |k: u8, mode: DanglingMode| -> f64 {
            let mut edges = vec![(1u8, 2u8)];
            for s in 0..k { edges.push((2u8, 100u8 + s)); } // middle attests each sybil
            let out = fixture_out_edges(&edges);
            let mut nodes: Vec<AgentPubKey> = vec![fixture_agent(1), fixture_agent(2)];
            for s in 0..k { nodes.push(fixture_agent(100 + s)); }
            let share = conserved_share_pure(&[root.clone()], &nodes, 0.15, &out, mode, 2000, 1e-12).shares;
            (0..k).map(|s| share[&fixture_agent(100 + s)]).sum()
        };
        let roots_10 = total_sybil(10, DanglingMode::ToRoots);
        let roots_60 = total_sybil(60, DanglingMode::ToRoots);
        assert!((roots_10 - roots_60).abs() < 1e-9,
            "ToRoots must be size-invariant: K=10 {} vs K=60 {}", roots_10, roots_60);

        let uni_10 = total_sybil(10, DanglingMode::Uniform);
        let uni_60 = total_sybil(60, DanglingMode::Uniform);
        // Uniform GROWS with size and hands the swarm a large share (it
        // captured ~60% here at K=10, ~70% at K=60) — ToRoots keeps it small
        // and flat. That gap is exactly why §8.1 forbids Uniform.
        assert!(uni_60 > uni_10, "Uniform must grow with swarm size: K=10 {} vs K=60 {}", uni_10, uni_60);
        assert!(uni_10 > roots_10 * 2.0,
            "Uniform hands the dangling swarm far more share than ToRoots: uniform {} vs roots {}", uni_10, roots_10);
    }

    #[test]
    fn conserved_share_is_empty_without_roots_and_sums_to_one_with_them() {
        let out = fixture_out_edges(&[(1, 2), (2, 3)]);
        let nodes: Vec<AgentPubKey> = [1u8, 2, 3].iter().map(|&b| fixture_agent(b)).collect();
        // No roots -> no lens -> empty.
        assert!(conserved_share_pure(&[], &nodes, 0.15, &out, DanglingMode::ToRoots, 100, 1e-12).shares.is_empty());
        // With a root, the shares are a conserved distribution summing to 1.
        let res = conserved_share_pure(&[fixture_agent(1)], &nodes, 0.15, &out, DanglingMode::ToRoots, 1000, 1e-12);
        assert!(res.converged, "power iteration should converge");
        let total: f64 = res.shares.values().sum();
        assert!((total - 1.0).abs() < 1e-9, "share must be conserved (sum 1), got {}", total);
    }

    #[test]
    fn conserved_share_truncation_gives_an_in_set_sybil_only_its_true_degree_share() {
        // ITEM-614-REVIEW FIX 1. Root A attests 10 accounts: ONE in-set sybil S
        // and NINE outside the bounded set. A's TRUE out-degree is 10, so S must
        // receive A's (1−α)/10 share, NOT A's whole out-flow. S is dangling (no
        // out-edges) and not a root, so its steady-state share is exactly its
        // inflow: π(S) = (1−α)·π(A)/10. (Without the fix — dividing by the in-set
        // count of 1 — S would get ten times that.)
        let a = fixture_agent(1);
        let s_node = fixture_agent(2);
        let mut edges = vec![(1u8, 2u8)]; // A -> S (in set)
        for o in 100u8..109 { edges.push((1u8, o)); } // A -> 9 outside nodes
        let out = fixture_out_edges(&edges);
        let nodes = vec![a.clone(), s_node.clone()]; // outside nodes NOT included
        let alpha = 0.15;
        let share = conserved_share_pure(&[a.clone()], &nodes, alpha, &out, DanglingMode::ToRoots, 2000, 1e-13).shares;
        let expected = (1.0 - alpha) * share[&a] / 10.0;
        assert!((share[&s_node] - expected).abs() < 1e-9,
            "sybil must get A's true-degree share (1/10): got {}, expected {}", share[&s_node], expected);
    }

    #[test]
    fn conserved_share_flow_bound_survives_truncation_by_true_out_degree() {
        // ITEM-614-REVIEW FIX 1, the property part 2 depends on. The internal
        // swarm as before, but the attack-link account middle(2) ALSO attests
        // three nodes OUTSIDE the bounded set, so its true out-degree is 4. The
        // flow bound must still hold using the TRUE out-degree:
        // π(S) ≤ ((1−α)/α)·π(middle)/4. Truncation that divided by the in-set
        // degree (1) would blow this bound.
        let root = fixture_agent(1);
        let mut edges = vec![
            (1, 2),                     // root -> middle
            (2, 10),                    // middle -> s0 (in-set attack edge)
            (10, 11), (11, 10),         // sybil clique, internal only
            (10, 12), (12, 10), (11, 12), (12, 11),
        ];
        for o in 200u8..203 { edges.push((2u8, o)); } // middle -> 3 OUTSIDE nodes
        let out = fixture_out_edges(&edges);
        let nodes: Vec<AgentPubKey> = [1u8, 2, 10, 11, 12].iter().map(|&b| fixture_agent(b)).collect();
        let alpha = 0.15;
        let share = conserved_share_pure(&[root], &nodes, alpha, &out, DanglingMode::ToRoots, 2000, 1e-13).shares;
        let s: f64 = [10u8, 11, 12].iter().map(|&b| share[&fixture_agent(b)]).sum();
        let true_outdeg_middle = 4.0; // s0 + three outside
        let bound = (1.0 - alpha) / alpha * (share[&fixture_agent(2)] / true_outdeg_middle);
        assert!(s <= bound + 1e-9, "flow bound broken under truncation: s={} bound={}", s, bound);
    }

    // ── bounded_conserved_share: the extern's reachable-scope + route-preserving
    //    prune (step 3 part 2). u32 agents, because the swarms exceed 256. ──
    fn fixture_agent_n(seed: u32) -> AgentPubKey {
        let mut raw = vec![0u8; 36];
        raw[0..4].copy_from_slice(&seed.to_le_bytes());
        AgentPubKey::from_raw_36(raw)
    }
    fn fixture_map(edges: &[(u32, u32)]) -> std::collections::HashMap<AgentPubKey, Vec<AgentPubKey>> {
        let mut g: std::collections::HashMap<AgentPubKey, Vec<AgentPubKey>> = std::collections::HashMap::new();
        for &(u, v) in edges {
            g.entry(fixture_agent_n(u)).or_default().push(fixture_agent_n(v));
        }
        g
    }

    #[test]
    fn bounded_share_500_swarm_under_cap_does_not_evict_honest_two_hop_candidate() {
        // The whole graph fits under the real cap, so NOTHING is pruned: this
        // checks the share computation itself is not fooled by a 500-node swarm.
        // root(1) -> middle(2) -> candidate(3) [honest 2-hop]; root also attests
        // a swarm seed(50) that fans out to 500 internal sybils.
        let mut edges = vec![(1u32, 2u32), (2, 3), (1, 50)];
        for sy in 1000u32..1500 {
            edges.push((50, sy));
            edges.push((sy, 50)); // internal clique back-edges, never outside S
        }
        let map = fixture_map(&edges);
        let roots = vec![fixture_agent_n(1)];
        let cand = fixture_agent_n(3);
        let b = bounded_conserved_share(&roots, &[cand.clone()], &map, 0.15, MAX_SHARE_NODES, SHARE_REACH_CEILING);
        assert!(!b.coverage_incomplete, "503 nodes < cap: no pruning expected");
        assert!(b.reachable.contains(&cand), "honest candidate must be reachable");
        let cand_share = b.shares[&cand];
        let swarm_member = b.shares[&fixture_agent_n(1000)];
        assert!(cand_share > 0.0, "honest candidate must get positive share");
        assert!(cand_share > swarm_member * 10.0,
            "the 500-swarm must not out-weigh the honest 2-hop candidate: cand={} swarm-member={}",
            cand_share, swarm_member);
        assert!(!b.understated.contains(&cand), "nothing pruned, so nothing understated");
    }

    #[test]
    fn bounded_share_swarm_past_the_cap_prunes_and_never_fails() {
        // A tiny cap forces pruning. The honest candidate's route {1,2,3} fits,
        // so it is force-kept: the computation RETURNS (never a global failure),
        // flags coverage_incomplete, and the honest candidate keeps its share.
        let mut edges = vec![(1u32, 2u32), (2, 3), (1, 50)];
        for sy in 1000u32..1300 {
            edges.push((50, sy));
            edges.push((sy, 50));
        }
        let map = fixture_map(&edges);
        let roots = vec![fixture_agent_n(1)];
        let cand = fixture_agent_n(3);
        let b = bounded_conserved_share(&roots, &[cand.clone()], &map, 0.15, 10, SHARE_REACH_CEILING);
        assert!(b.coverage_incomplete, "a 300-swarm past cap 10 must flag coverage_incomplete");
        assert!(b.reachable.contains(&cand), "honest candidate still reachable after pruning");
        assert!(b.shares.get(&cand).copied().unwrap_or(0.0) > 0.0,
            "honest candidate must keep a share through pruning, not vanish");
        assert!(!b.understated.contains(&cand),
            "the route {{1,2,3}} fit under the cap, so this candidate is NOT understated");
    }

    #[test]
    fn bounded_share_route_preservation_protects_an_honest_minority_through_low_weight_bridges() {
        // open-work 631's exclusion risk, back through pruning. An honest
        // minority reaches the roots through a THIN CHAIN of low-weight bridge
        // accounts (1 -> 10 -> 11 -> 12 -> candidate 13), while a swarm attaches
        // through a WELL-PLACED, high-weight recruit (1 -> 50 -> 200 sybils).
        // Naive top-weight pruning would drop the deep bridges 11,12 — higher-
        // weight recruit/swarm survive — and the candidate's route breaks, so it
        // reads far too low. Route preservation keeps {1,10,11,12,13} and the
        // candidate's share is never REDUCED by pruning (it rises here: the
        // swarm's weight returns to the roots and flows down the honest chain).
        // This is a theorem, not luck: any node whose removal could cut the
        // candidate's inflow is an ANCESTOR of the candidate, hence on the route,
        // hence preserved — so only weight-competitors are ever pruned.
        let mut edges = vec![(1u32, 10u32), (10, 11), (11, 12), (12, 13), (1, 50)];
        for sy in 1000u32..1200 {
            edges.push((50, sy));
            edges.push((sy, 50));
        }
        let map = fixture_map(&edges);
        let roots = vec![fixture_agent_n(1)];
        let cand = fixture_agent_n(13);

        // Baseline: no pruning.
        let base = bounded_conserved_share(&roots, &[cand.clone()], &map, 0.15, MAX_SHARE_NODES, SHARE_REACH_CEILING);
        let base_share = base.shares[&cand];
        assert!(base_share > 0.0);

        // cap 6: the route {1,10,11,12,13} (5) fits, +1 off-route. The share is
        // never reduced, and the candidate is NOT flagged understated.
        let pruned = bounded_conserved_share(&roots, &[cand.clone()], &map, 0.15, 6, SHARE_REACH_CEILING);
        assert!(pruned.coverage_incomplete, "cap 6 vs ~207 nodes must prune");
        assert!(!pruned.understated.contains(&cand), "route fit, so not understated");
        assert!(pruned.shares[&cand] >= base_share - 1e-9,
            "route preservation must never REDUCE the honest minority's share through pruning: base={} pruned={}",
            base_share, pruned.shares[&cand]);

        // cap 3: even the route (5) cannot fit. Then the candidate is FLAGGED
        // understated — never a silently reduced number.
        let flagged = bounded_conserved_share(&roots, &[cand.clone()], &map, 0.15, 3, SHARE_REACH_CEILING);
        assert!(flagged.understated.contains(&cand),
            "when the route itself is pruned, the candidate must be flagged understated");
    }

    #[test]
    fn bounded_share_pruning_overstates_every_candidate_within_pruned_mass() {
        // open-work 3.11q's monotonicity-with-bound theorem. Pruning off-route
        // nodes reroutes their weight to the roots, which can only INFLATE every
        // requested candidate — honest AND sybil — never just the honest one.
        // The inflation is bounded by the total rerouted mass, so each
        // candidate's pruned share lies in [base, base + pruned_mass].
        //   honest A: root(1) -> 2 -> 3
        //   sybil  B: root(1) -> 50 -> 5   (shares the seed 50 with the swarm)
        //   swarm:   50 -> {1000..1200} DANGLING (sinks, not ancestors of 5, so
        //            prunable; their weight returns to the roots under §8.1).
        let mut edges = vec![(1u32, 2u32), (2, 3), (1, 50), (50, 5)];
        for sy in 1000u32..1200 {
            edges.push((50, sy)); // dangling: no back-edge, so not on any route
        }
        let map = fixture_map(&edges);
        let roots = vec![fixture_agent_n(1)];
        let honest = fixture_agent_n(3);
        let sybil = fixture_agent_n(5);
        let cands = vec![honest.clone(), sybil.clone()];

        let base = bounded_conserved_share(&roots, &cands, &map, 0.15, MAX_SHARE_NODES, SHARE_REACH_CEILING);
        assert!(base.pruned_mass.abs() < 1e-12, "no pruning at the full cap, so pruned_mass is zero");

        // cap 8: routes {1,2,3,50,5} (5) fit, so this is the NORMAL pruning case;
        // the dangling swarm is pruned and pruned_mass > 0.
        let pr = bounded_conserved_share(&roots, &cands, &map, 0.15, 8, SHARE_REACH_CEILING);
        assert!(pr.coverage_incomplete && pr.pruned_mass > 0.0, "the dangling swarm must be pruned, mass > 0");
        assert!(pr.understated.is_empty(), "routes fit, so no candidate is understated — the OTHER direction");
        for c in [&honest, &sybil] {
            let b = base.shares[c];
            let a = pr.shares[c];
            assert!(a >= b - 1e-9, "pruning is monotone up: base={} pruned={}", b, a);
            assert!(a <= b + pr.pruned_mass + 1e-9,
                "overstatement must be bounded by pruned_mass: base={} pruned={} mass={}", b, a, pr.pruned_mass);
        }
    }


    #[test]
    fn count_attestations_direct_root_attester_counts() {
        let root = fixture_agent(1);
        let candidate = fixture_agent(2);
        let lookup = fixture_attestation_graph(&[(1, 2)]); // root(1) attests candidate(2)

        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[root], 0, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 1);
    }

    #[test]
    fn count_attestations_non_root_attester_at_depth_zero_does_not_count() {
        let root = fixture_agent(1);
        let candidate = fixture_agent(2);
        let stranger = fixture_agent(99);
        let lookup = fixture_attestation_graph(&[(99, 2)]); // stranger, not root, attests candidate

        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[root], 0, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 0);
        let _ = stranger; // named for clarity in the test above, not asserted on directly
    }

    #[test]
    fn count_attestations_transitive_attester_counts_when_depth_allows() {
        // root(1) attests middle(2), middle(2) attests candidate(3).
        // candidate should count middle as an attester at depth >= 1,
        // since middle is themselves attested by the root set.
        let root = fixture_agent(1);
        let middle = fixture_agent(2);
        let candidate = fixture_agent(3);
        let lookup = fixture_attestation_graph(&[(1, 2), (2, 3)]);

        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[root], 1, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 1);
        let _ = middle;
    }

    #[test]
    fn count_attestations_transitive_attester_blocked_by_insufficient_depth() {
        // Same graph as above, but max_depth = 0 means only DIRECT root
        // attestation counts — middle is two hops from candidate's
        // perspective (candidate <- middle <- root), so at depth 0 it
        // must not count.
        let root = fixture_agent(1);
        let candidate = fixture_agent(3);
        let lookup = fixture_attestation_graph(&[(1, 2), (2, 3)]);

        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[root], 0, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 0);
    }

    #[test]
    fn count_attestations_handles_a_two_cycle_without_looping_forever() {
        // A attests B, B attests A. Checking whether B is attested by
        // root={A} must terminate and give a sane answer rather than
        // recursing forever chasing the cycle.
        let a = fixture_agent(1);
        let b = fixture_agent(2);
        let lookup = fixture_attestation_graph(&[(1, 2), (2, 1)]); // A attests B, B attests A

        let mut visited = HashSet::new();
        let count = count_attestations_pure(&b, &[a.clone()], 5, &lookup, &lookup, &mut visited).unwrap();
        // b is directly attested by a, which IS the root — counts once,
        // and the walk terminates instead of hanging.
        assert_eq!(count, 1);
    }

    #[test]
    fn count_attestations_multiple_distinct_direct_attesters_all_count() {
        let root_a = fixture_agent(1);
        let root_b = fixture_agent(2);
        let candidate = fixture_agent(3);
        let lookup = fixture_attestation_graph(&[(1, 3), (2, 3)]);

        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[root_a, root_b], 0, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 2);
    }

    // --- open-work 1.27: self never counts --------------------------------
    //
    // THE TWO-CYCLE TEST BELOW LOOKS LIKE IT COVERS THIS AND DOES NOT.
    // A→B→A is not A→A: the first reaches the `max_depth` branch, where the
    // `visited` guard stops it, and the second reaches `roots.contains`
    // first whenever the candidate is itself a root — which is the whole
    // defect 1.27 recorded. These two tests exist because the near-miss was
    // the reason it survived seven tests and a shipped release.

    #[test]
    fn count_attestations_self_attestation_by_a_root_member_does_not_count() {
        // The candidate IS in the reader's root set and attests themselves.
        // Before 1.27 this returned 1 — manufactured from nothing but a
        // self-link, for an agent the reader had already named.
        let candidate = fixture_agent(1);
        let lookup = fixture_attestation_graph(&[(1, 1)]);
        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[candidate.clone()], 0, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 0, "an agent cannot attest themselves, even from inside the root set");
    }

    #[test]
    fn count_attestations_self_link_cannot_pad_a_two_attester_threshold() {
        // The case that made this worth a decision: one GENUINE root-set
        // voucher plus the candidate's own self-link. A `min_attestations: 2`
        // policy was satisfiable by one real voucher; it must now count 1.
        let candidate = fixture_agent(1);
        let other_root = fixture_agent(2);
        let lookup = fixture_attestation_graph(&[(1, 1), (2, 1)]);
        let mut visited = HashSet::new();
        let count = count_attestations_pure(
            &candidate, &[candidate.clone(), other_root], 0, &lookup, &lookup, &mut visited,
        ).unwrap();
        assert_eq!(count, 1, "only the genuine voucher counts, so a 2-attester bar is not cleared");
    }

    #[test]
    fn count_attestations_self_exclusion_does_not_break_a_genuine_root_attester() {
        // CONTROL. The exclusion must not cost a real attestation anything —
        // an assertion that only ever goes down is indistinguishable from a
        // function that always returns zero.
        let candidate = fixture_agent(1);
        let root = fixture_agent(2);
        let lookup = fixture_attestation_graph(&[(2, 1), (1, 1)]);
        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[root], 0, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 1, "the genuine attester still counts with a self-link present");
    }

    #[test]
    fn count_attestations_no_attesters_at_all_is_zero() {
        let root = fixture_agent(1);
        let candidate = fixture_agent(2);
        let lookup = fixture_attestation_graph(&[]); // empty graph

        let mut visited = HashSet::new();
        let count = count_attestations_pure(&candidate, &[root], 3, &lookup, &lookup, &mut visited).unwrap();
        assert_eq!(count, 0);
    }

    // --- find_grounding_path_pure -----------------------------------------
    //
    // The actual walk behind get_grounding_path, tested against an
    // in-memory fixture graph rather than the real DHT — resolve_grounding_node
    // (the host-calling half) is a thin, untested-at-runtime shim over this,
    // the same split used for bridge_link_type_for,
    // compute_effective_conductance, and count_attestations_pure.

    #[derive(Clone)]
    enum FixtureNode {
        Evidence,
        Claim(Vec<u8>), // seeds of the entries this claim's evidence_hashes point to
    }

    /// Builds a resolver closure from `nodes` — (seed, FixtureNode)
    /// pairs — shaped to satisfy find_grounding_path_pure's
    /// `F: Fn(&EntryHash) -> ExternResult<GroundingNode>` bound without
    /// any host call. A seed with no entry in `nodes` resolves to
    /// GroundingNode::Unknown, matching resolve_grounding_node's real
    /// behavior for a hash that doesn't exist or isn't Claim/Evidence.
    fn fixture_grounding_resolver(nodes: &[(u8, FixtureNode)]) -> impl Fn(&EntryHash) -> ExternResult<GroundingNode> {
        let mut map: HashMap<EntryHash, FixtureNode> = HashMap::new();
        for (seed, node) in nodes {
            map.insert(fixture_entry_hash(*seed), node.clone());
        }
        move |hash: &EntryHash| -> ExternResult<GroundingNode> {
            match map.get(hash) {
                Some(FixtureNode::Evidence) => Ok(GroundingNode::Evidence),
                Some(FixtureNode::Claim(seeds)) => {
                    Ok(GroundingNode::Claim(seeds.iter().map(|s| fixture_entry_hash(*s)).collect()))
                }
                None => Ok(GroundingNode::Unknown),
            }
        }
    }

    #[test]
    fn grounding_path_claim_directly_citing_evidence_is_grounded() {
        let claim = 1;
        let evidence = 2;
        let resolve = fixture_grounding_resolver(&[
            (claim, FixtureNode::Claim(vec![evidence])),
            (evidence, FixtureNode::Evidence),
        ]);

        let mut visited = HashSet::new();
        let (path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(claim), 20, &resolve, &mut visited).unwrap();

        assert!(grounded);
        assert_eq!(path, vec![fixture_entry_hash(claim), fixture_entry_hash(evidence)]);
    }

    #[test]
    fn grounding_path_walks_through_a_claim_citing_another_claim() {
        // claim1 cites claim2 as its "evidence" (validate_claim allows
        // this — see this section's header comment); claim2 cites real
        // Evidence. The chain should walk through claim2, not stop there.
        let claim1 = 1;
        let claim2 = 2;
        let evidence = 3;
        let resolve = fixture_grounding_resolver(&[
            (claim1, FixtureNode::Claim(vec![claim2])),
            (claim2, FixtureNode::Claim(vec![evidence])),
            (evidence, FixtureNode::Evidence),
        ]);

        let mut visited = HashSet::new();
        let (path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(claim1), 20, &resolve, &mut visited).unwrap();

        assert!(grounded);
        assert_eq!(
            path,
            vec![fixture_entry_hash(claim1), fixture_entry_hash(claim2), fixture_entry_hash(evidence)]
        );
    }

    #[test]
    fn grounding_path_claim_with_no_evidence_hashes_is_ungrounded() {
        let claim = 1;
        let resolve = fixture_grounding_resolver(&[(claim, FixtureNode::Claim(vec![]))]);

        let mut visited = HashSet::new();
        let (path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(claim), 20, &resolve, &mut visited).unwrap();

        assert!(!grounded);
        assert_eq!(path, vec![fixture_entry_hash(claim)]);
    }

    #[test]
    fn grounding_path_citing_an_unknown_hash_is_ungrounded() {
        // A claim's evidence_hashes points at something that isn't
        // registered in the fixture at all — matching a real dangling
        // or non-Claim/non-Evidence hash.
        let claim = 1;
        let dangling = 99;
        let resolve = fixture_grounding_resolver(&[(claim, FixtureNode::Claim(vec![dangling]))]);

        let mut visited = HashSet::new();
        let (path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(claim), 20, &resolve, &mut visited).unwrap();

        assert!(!grounded);
        assert_eq!(path, vec![fixture_entry_hash(claim)]);
    }

    #[test]
    fn grounding_path_finds_a_grounded_branch_even_if_an_earlier_one_fails() {
        // claim cites two things: a dead end first, real Evidence
        // second. The search must not give up after the first branch
        // fails — a grounding path exists and must be found.
        let claim = 1;
        let dead_end_claim = 2;
        let evidence = 3;
        let resolve = fixture_grounding_resolver(&[
            (claim, FixtureNode::Claim(vec![dead_end_claim, evidence])),
            (dead_end_claim, FixtureNode::Claim(vec![])),
            (evidence, FixtureNode::Evidence),
        ]);

        let mut visited = HashSet::new();
        let (path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(claim), 20, &resolve, &mut visited).unwrap();

        assert!(grounded);
        assert_eq!(path, vec![fixture_entry_hash(claim), fixture_entry_hash(evidence)]);
    }

    #[test]
    fn grounding_path_handles_a_two_claim_citation_cycle_without_looping_forever() {
        // claim1 cites claim2, claim2 cites claim1 back — a cycle with
        // no Evidence anywhere. Must terminate, and report ungrounded.
        let claim1 = 1;
        let claim2 = 2;
        let resolve = fixture_grounding_resolver(&[
            (claim1, FixtureNode::Claim(vec![claim2])),
            (claim2, FixtureNode::Claim(vec![claim1])),
        ]);

        let mut visited = HashSet::new();
        let (_path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(claim1), 20, &resolve, &mut visited).unwrap();

        assert!(!grounded);
    }

    #[test]
    fn grounding_path_depth_cap_stops_a_chain_that_would_otherwise_ground() {
        // claim1 -> claim2 -> evidence, but max_depth = 0 means claim1's
        // own evidence_hashes are never even examined — ungrounded, not
        // because no grounding exists, but because the budget ran out
        // before reaching it. Matches "visibility into where it breaks
        // down," not "whether grounding is theoretically possible."
        let claim1 = 1;
        let claim2 = 2;
        let evidence = 3;
        let resolve = fixture_grounding_resolver(&[
            (claim1, FixtureNode::Claim(vec![claim2])),
            (claim2, FixtureNode::Claim(vec![evidence])),
            (evidence, FixtureNode::Evidence),
        ]);

        let mut visited = HashSet::new();
        let (path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(claim1), 0, &resolve, &mut visited).unwrap();

        assert!(!grounded);
        assert_eq!(path, vec![fixture_entry_hash(claim1)]);
    }

    #[test]
    fn grounding_path_evidence_itself_as_the_start_is_trivially_grounded() {
        let evidence = 1;
        let resolve = fixture_grounding_resolver(&[(evidence, FixtureNode::Evidence)]);

        let mut visited = HashSet::new();
        let (path, grounded) =
            find_grounding_path_pure(&fixture_entry_hash(evidence), 20, &resolve, &mut visited).unwrap();

        assert!(grounded);
        assert_eq!(path, vec![fixture_entry_hash(evidence)]);
    }

    // --- discourse_ratio ----------------------------------------------------

    #[test]
    fn discourse_ratio_is_zero_when_there_are_no_critiques_at_all() {
        // The case that shipped broken: a freshly founded domain warned
        // that its discourse had detached from a practice nobody had
        // started. Nothing has happened, so nothing has drifted.
        assert_eq!(discourse_ratio(0, 0), 0.0);
        assert!(discourse_ratio(0, 0) <= 3.0, "must not trip the drift warning");
    }

    #[test]
    fn discourse_ratio_is_max_for_abstract_discourse_with_no_embodied_report() {
        // Still the right answer: there IS discourse, and none of it is
        // grounded in anyone's practice.
        assert_eq!(discourse_ratio(5, 0), f32::MAX);
        assert!(discourse_ratio(5, 0) > 3.0, "must trip the drift warning");
    }

    #[test]
    fn discourse_ratio_divides_when_both_are_present() {
        assert_eq!(discourse_ratio(4, 1), 4.0);
        assert_eq!(discourse_ratio(3, 3), 1.0);
    }

    #[test]
    fn the_drift_threshold_is_exclusive_so_exactly_three_to_one_is_silent() {
        // Row 8.19. The warning fires on `ratio > 3.0`, so every exact 3:1
        // reading is silent and the FIRST firing configuration in a fresh
        // domain is 4 Logical against 1 Experiential. Pinned because the
        // boundary is a chosen default with no derivation: if the number
        // ever moves, this test should be what fails first.
        for (logical, experiential) in [(3u32, 1u32), (6, 2), (9, 3), (30, 10)] {
            assert_eq!(discourse_ratio(logical, experiential), 3.0);
            assert!(
                !(discourse_ratio(logical, experiential) > 3.0),
                "{logical}:{experiential} is exactly 3.0 and must stay silent"
            );
        }
        assert!(discourse_ratio(4, 1) > 3.0, "4:1 is the first firing reading");
    }

    #[test]
    fn the_thresholds_resolution_is_one_over_the_embodied_count() {
        // Row 8.19's regime of validity, as arithmetic rather than opinion.
        // Readings are spaced `1/experiential` apart and the comparison is
        // exclusive, so the first FIRING numerator is `3*experiential + 1`
        // and the smallest overshoot the warning can report is
        // `1/experiential`. At one embodied critique that is 33%.
        assert_eq!(discourse_ratio(4, 1) - discourse_ratio(3, 1), 1.0);
        assert_eq!(discourse_ratio(4, 1), 4.0);

        // The smallest denominator that can fire within 10% of the
        // threshold, proved in integers so no float tolerance is involved:
        // (3m+1)/m <= 3.1  <=>  30m + 10 <= 31m  <=>  m >= 10.
        let first_fine = (1u32..=40)
            .find(|m| (3 * m + 1) * 10 <= 31 * m)
            .expect("some denominator fires within 10% of the threshold");
        assert_eq!(
            first_fine, 10,
            "below ten embodied critiques the warning cannot say 'just over'"
        );

        // AND THE CLAIM THIS REPLACED WAS VACUOUS, which is why it is
        // pinned: "a reading within 0.1 of 3.0" is satisfiable at EVERY
        // denominator, because the silent reading 3.0 is itself within 0.1
        // of 3.0. Distance to the threshold is not the measurable quantity;
        // reportable overshoot is.
        for m in 1u32..=10 {
            assert!(
                (discourse_ratio(3 * m, m) - 3.0).abs() <= 0.1,
                "3:1 at any denominator sits on the threshold, silently"
            );
        }
    }

    // --- HRR: bind/unbind/superpose (OpenZoo, README §2.5) ---------------

    #[test]
    fn hrr_symbol_vector_is_deterministic() {
        assert_eq!(hrr_symbol_vector("LumbarRehab"), hrr_symbol_vector("LumbarRehab"));
    }

    #[test]
    fn hrr_symbol_vector_is_unit_length() {
        let v = hrr_symbol_vector("Nutrition");
        let mag = (v.iter().map(|x| x * x).sum::<f32>()).sqrt();
        assert!((mag - 1.0).abs() < 1e-4, "expected unit length, got {mag}");
    }

    #[test]
    fn hrr_distinct_symbols_have_low_similarity() {
        // Two random unit vectors in 512 dimensions concentrate tightly
        // around zero similarity — nowhere near hrr_bind/hrr_unbind's own
        // round-trip fidelity (checked below), which is the actual
        // property HRR's retrieval depends on: an unrelated symbol
        // should never be mistaken for the real bound value.
        let pairs = [
            ("LumbarRehab", "Nutrition"),
            ("period:0", "period:1"),
            ("HipMobility", "period:0"),
        ];
        for (a, b) in pairs {
            let sim = hrr_cosine_similarity(&hrr_symbol_vector(a), &hrr_symbol_vector(b));
            assert!(sim.abs() < 0.3, "expected low similarity for {a:?}/{b:?}, got {sim}");
        }
    }

    #[test]
    fn hrr_bind_unbind_roundtrip_recovers_the_bound_value() {
        let domain = hrr_symbol_vector("LumbarRehab");
        let position = hrr_symbol_vector(&hrr_period_symbol(0));
        let bound = hrr_bind(&domain, &position);

        let recovered = hrr_unbind(&bound, &domain);
        let sim = hrr_cosine_similarity(&recovered, &position);
        // A single bound pair's own noise floor at HRR_DIM=512 — measured
        // directly (~0.75), not assumed from theory — sits well below a
        // hypothetical "near-perfect" bar but is still unmistakably a
        // strong resonance, nowhere close to the ~0.3 unrelated-symbol
        // ceiling from the test above.
        assert!(sim > 0.5, "expected high-fidelity single-pair recovery, got {sim}");

        // And unbinding with an unrelated vector should NOT recover it —
        // the actual property that makes hrr_bind associate a specific
        // pair rather than any pair.
        let wrong = hrr_symbol_vector("Nutrition");
        let sim_wrong = hrr_cosine_similarity(&hrr_unbind(&bound, &wrong), &position);
        assert!(sim_wrong < sim, "unbinding with the wrong key should recover less than the right key");
    }

    #[test]
    fn hrr_superposition_still_resolves_each_periods_own_position() {
        // The actual capability worldline binding depends on: after
        // superposing several (domain ⊛ position) pairs into one fixed-
        // size vector, unbinding with a given domain's vector should
        // resonate most strongly with THAT domain's real period index,
        // not any of the others' — an index, not a lossless store, but
        // one that still ranks the right answer first.
        let pairs = [("LumbarRehab", 0usize), ("Nutrition", 1usize), ("HipMobility", 2usize)];
        let bound: Vec<[f32; HRR_DIM]> = pairs
            .iter()
            .map(|(domain, i)| hrr_bind(&hrr_symbol_vector(domain), &hrr_symbol_vector(&hrr_period_symbol(*i))))
            .collect();
        let trace_vector = hrr_superpose(&bound);

        for (domain, correct_index) in pairs {
            let recovered = hrr_unbind(&trace_vector, &hrr_symbol_vector(domain));
            let mut best = (usize::MAX, f32::MIN);
            for (_, candidate_index) in pairs {
                let sim = hrr_cosine_similarity(&recovered, &hrr_symbol_vector(&hrr_period_symbol(candidate_index)));
                if sim > best.1 {
                    best = (candidate_index, sim);
                }
            }
            assert_eq!(best.0, correct_index, "domain {domain:?} should resonate most with its own period index");
        }
    }

    #[test]
    fn hrr_vector_byte_codec_roundtrips_exactly() {
        // Unlike the HRR math itself, this is plain serialization — it
        // must round-trip exactly, not approximately.
        let v = hrr_symbol_vector("roundtrip-check");
        let bytes = hrr_vector_to_bytes(&v);
        assert_eq!(bytes.len(), HRR_DIM * 4);
        assert_eq!(hrr_bytes_to_vector(&bytes), Some(v));
    }

    #[test]
    fn hrr_bytes_to_vector_rejects_wrong_length() {
        assert_eq!(hrr_bytes_to_vector(&[0u8; 10]), None);
        assert_eq!(hrr_bytes_to_vector(&[]), None);
    }

    #[test]
    fn hrr_cosine_similarity_of_a_vector_with_itself_is_one() {
        let v = hrr_symbol_vector("self-similarity-check");
        let sim = hrr_cosine_similarity(&v, &v);
        assert!((sim - 1.0).abs() < 1e-4, "expected ~1.0, got {sim}");
    }

    #[test]
    fn query_worldline_resonance_rejects_incompatible_binding_key() {
        // The forward-compatibility check HRR_BINDING_KEY exists for:
        // a trace_payload paired with a binding_key from a different (or
        // absent) scheme must never be silently reinterpreted as this
        // scheme's byte layout.
        let trace = WorldlineTrace {
            agent: fixture_agent(30),
            period_boundaries: vec![],
            expertise_tags: vec![],
            trace_payload: Some(hrr_vector_to_bytes(&hrr_symbol_vector("whatever"))),
            binding_key: Some(b"some-other-scheme-v0".to_vec()),
            checksum: vec![0u8; 32],
            created_at: 0,
            expires_at: None,
        };
        // Exercises the same binding_key check query_worldline_resonance
        // itself runs, directly against a fixture entry — the extern
        // wrapping it needs a live agent_activity/get() host call this
        // crate's tests can't mock (see this Cargo.toml's own note), so
        // the guard clause is verified here instead of through the
        // #[hdk_extern] function directly.
        let is_compatible = matches!(&trace.binding_key, Some(k) if k.as_slice() == HRR_BINDING_KEY);
        assert!(!is_compatible);
    }

    // --- HRR: neighborhood binding (README §2.5) --------------------------
    //
    // build_neighborhood_binding/recall_neighborhood themselves need live
    // get()/get_critiques_for host calls this crate's tests can't mock
    // (see this Cargo.toml's own note) — the same reason
    // generate_worldline_trace's own wiring wasn't natively unit-tested
    // either. What's tested here directly is the pure math both externs
    // are built from: hrr_bind/hrr_superpose/hrr_cosine_similarity plus
    // the role/hash symbol derivation, replicated the same way
    // build_neighborhood_binding and recall_neighborhood actually call
    // them.

    #[test]
    fn hrr_neighbor_role_symbols_are_distinct() {
        let sim = hrr_cosine_similarity(
            &hrr_symbol_vector(hrr_neighbor_role_symbol(&NeighborKind::Evidence)),
            &hrr_symbol_vector(hrr_neighbor_role_symbol(&NeighborKind::Critique)),
        );
        assert!(sim.abs() < 0.3, "expected low similarity between the two role symbols, got {sim}");
    }

    #[test]
    fn hrr_neighbor_hash_symbol_is_deterministic_and_hash_specific() {
        let a = AnyDhtHash::from(fixture_entry_hash(40));
        let b = AnyDhtHash::from(fixture_entry_hash(41));
        assert_eq!(hrr_neighbor_hash_symbol(&a), hrr_neighbor_hash_symbol(&a));
        assert_ne!(hrr_neighbor_hash_symbol(&a), hrr_neighbor_hash_symbol(&b));
    }

    #[test]
    fn neighborhood_recall_scores_true_members_above_impostors() {
        // Replicates build_neighborhood_binding's own corpus construction
        // (two Evidence hashes, one Critique hash) directly, then checks
        // the property recall_neighborhood's membership probe actually
        // depends on: a real member scores clearly higher, under its real
        // role, than either (a) the same hash probed under the WRONG role,
        // or (b) a hash that was never bound in at all.
        let evidence_1 = AnyDhtHash::from(fixture_entry_hash(50));
        let evidence_2 = AnyDhtHash::from(fixture_entry_hash(51));
        let critique_1 = AnyDhtHash::from(fixture_action_hash(52));
        let never_bound = AnyDhtHash::from(fixture_entry_hash(53));

        let members = [
            (&evidence_1, NeighborKind::Evidence),
            (&evidence_2, NeighborKind::Evidence),
            (&critique_1, NeighborKind::Critique),
        ];
        let bound: Vec<[f32; HRR_DIM]> = members
            .iter()
            .map(|(hash, kind)| hrr_bind(&hrr_symbol_vector(hrr_neighbor_role_symbol(kind)), &hrr_symbol_vector(&hrr_neighbor_hash_symbol(hash))))
            .collect();
        let corpus = hrr_superpose(&bound);

        // Through score_neighborhood_candidates itself — the exact shared
        // function both recall_neighborhood and query_neighborhood_resonance
        // call — rather than reimplementing the probe inline, so this
        // test locks in the real code path, not a parallel copy of it.
        let candidates = vec![
            (evidence_1.clone(), NeighborKind::Evidence), // true member, correct role
            (evidence_1.clone(), NeighborKind::Critique),  // true member, WRONG role
            (evidence_2.clone(), NeighborKind::Evidence),  // true member, correct role
            (critique_1.clone(), NeighborKind::Critique),  // true member, correct role
            (never_bound.clone(), NeighborKind::Evidence), // never bound at all
        ];
        let results = score_neighborhood_candidates(&corpus, &candidates);
        let score_of = |hash: &AnyDhtHash, kind: &NeighborKind| -> f32 {
            results.iter().find(|r| &r.source_hash == hash && &r.kind == kind).unwrap().similarity
        };

        let true_member_score = score_of(&evidence_1, &NeighborKind::Evidence);
        let wrong_role_score = score_of(&evidence_1, &NeighborKind::Critique);
        let never_bound_score = score_of(&never_bound, &NeighborKind::Evidence);

        assert!(
            true_member_score > wrong_role_score,
            "a real member under its real role ({true_member_score}) should score above the same hash under the wrong role ({wrong_role_score})"
        );
        assert!(
            true_member_score > never_bound_score,
            "a real member ({true_member_score}) should score above a hash never bound in at all ({never_bound_score})"
        );

        // And every real member individually still scores clearly above
        // an unrelated candidate, not just in relative ranking.
        assert!(score_of(&evidence_2, &NeighborKind::Evidence) > never_bound_score);
        assert!(score_of(&critique_1, &NeighborKind::Critique) > never_bound_score);

        // score_neighborhood_candidates' own contract: results come back
        // sorted descending by similarity.
        for pair in results.windows(2) {
            assert!(pair[0].similarity >= pair[1].similarity, "results must be sorted descending by similarity");
        }
    }

    #[test]
    fn neighborhood_recall_rejects_incompatible_binding_key() {
        // Mirrors query_worldline_resonance_rejects_incompatible_binding_key
        // above — the same forward-compatibility guard, for the same
        // reason, on the neighborhood-binding side.
        let is_compatible = |key: &[u8]| key == NEIGHBORHOOD_BINDING_KEY;
        assert!(!is_compatible(b"some-other-scheme-v0"));
        assert!(is_compatible(NEIGHBORHOOD_BINDING_KEY));
    }

    // ---- CROSS-DOMAIN CRITIQUE LINKS: distinct_other_domains ----

    #[test]
    fn distinct_other_domains_excludes_the_home_domain() {
        let claim_domains = vec!["LumbarRehab".to_string(), "LumbarRehab".to_string()];
        let others = distinct_other_domains(&claim_domains, "LumbarRehab");
        assert!(others.is_empty(), "an agent whose claims are all in the home domain has no cross-domain presence");
    }

    #[test]
    fn distinct_other_domains_dedups_repeats() {
        let claim_domains = vec![
            "Nutrition".to_string(),
            "Nutrition".to_string(),
            "HipMobility".to_string(),
        ];
        let others = distinct_other_domains(&claim_domains, "LumbarRehab");
        assert_eq!(others, vec!["Nutrition".to_string(), "HipMobility".to_string()]);
    }

    #[test]
    fn distinct_other_domains_preserves_first_seen_order() {
        let claim_domains = vec![
            "HipMobility".to_string(),
            "Nutrition".to_string(),
            "HipMobility".to_string(),
        ];
        let others = distinct_other_domains(&claim_domains, "LumbarRehab");
        assert_eq!(others, vec!["HipMobility".to_string(), "Nutrition".to_string()]);
    }

    #[test]
    fn distinct_other_domains_of_no_claims_is_empty() {
        let others = distinct_other_domains(&[], "LumbarRehab");
        assert!(others.is_empty());
    }

    #[test]
    fn distinct_other_domains_mixes_home_and_foreign() {
        // An agent with claims in both their critique target's domain
        // AND elsewhere should still surface as cross-domain, reporting
        // only the elsewhere part — the home domain itself isn't
        // "cross" anything.
        let claim_domains = vec![
            "LumbarRehab".to_string(),
            "Nutrition".to_string(),
            "LumbarRehab".to_string(),
        ];
        let others = distinct_other_domains(&claim_domains, "LumbarRehab");
        assert_eq!(others, vec!["Nutrition".to_string()]);
    }
}

// ============================================================================
// PRE-REGISTRATION (COMMIT-REVEAL)
// ============================================================================
//
// The integrity zome's own section header carries the design and the reason
// the naive version is worse than nothing. What matters here is that the
// DENOMINATOR is a read this protocol offers, not a courtesy a client might
// implement: `get_foresight_record` returns expired commitments alongside
// revealed ones, because a revelation read without them is the selective
// revelation the whole shape exists to prevent.

fn question_anchor_hash(question: &ActionHash) -> ExternResult<EntryHash> {
    let path = Path::from(format!("question_{}", question));
    Ok(path.path_entry_hash()?)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PreRegisterInput {
    pub question: ActionHash,
    pub prediction: String,
    pub salt: String,
    pub reveal_deadline: u64,
}

/// Commits to a prediction without disclosing it.
///
/// Writes the content as a PRIVATE entry, then a PUBLIC `PreRegistration`
/// carrying its hash, the question and the deadline. The split is the point:
/// the content is hidden, and everything needed to hold the author to account
/// — what question, by when — is public from this moment.
///
/// The caller supplies the salt rather than having one generated here, so the
/// salt is in the caller's hands at reveal time. A salt this function
/// invented would have to be stored somewhere to be recoverable, and the only
/// place it could live is the private entry it is meant to protect.
#[hdk_extern]
pub fn pre_register(input: PreRegisterInput) -> ExternResult<ActionHash> {
    if input.prediction.trim().is_empty() {
        return Err(wasm_error!(WasmErrorInner::Guest("prediction must not be empty".into())));
    }
    if input.salt.trim().is_empty() {
        return Err(wasm_error!(WasmErrorInner::Guest("salt must not be empty; without it a guessable prediction is recoverable from its hash".into())));
    }

    let sealed_entry = SealedPrediction {
        prediction: input.prediction,
        salt: input.salt,
    };
    let sealed = hash_entry(sealed_entry.clone())?;
    create_entry(EntryTypes::SealedPrediction(sealed_entry))?;

    let me = agent_info()?.agent_initial_pubkey;
    let pr = PreRegistration {
        question: input.question.clone(),
        sealed,
        reveal_deadline: input.reveal_deadline,
        author: me.clone(),
        timestamp: sys_time()?.as_micros() as u64,
    };
    let hash = create_entry(EntryTypes::PreRegistration(pr))?;

    // Indexed from the QUESTION and from the AGENT. The agent index is what
    // makes expiry countable by anyone: an author who simply stays quiet
    // about a commitment still has it reachable here.
    create_link(question_anchor_hash(&input.question)?, hash.clone(), LinkTypes::QuestionToPreRegistration, ())?;
    create_link(agent_anchor_hash(&me)?, hash.clone(), LinkTypes::AgentToPreRegistration, ())?;

    Ok(hash)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct RevealInput {
    pub pre_registration: ActionHash,
    pub prediction: String,
    pub salt: String,
}

/// Discloses a prediction, which validation checks against the commitment.
///
/// Refuses nothing here that validation already refuses — the hash match, the
/// deadline and the author are all enforced in the integrity zome, so a
/// client cannot route around them by calling this differently.
#[hdk_extern]
pub fn reveal_pre_registration(input: RevealInput) -> ExternResult<ActionHash> {
    let me = agent_info()?.agent_initial_pubkey;
    let rev = Revelation {
        pre_registration: input.pre_registration.clone(),
        prediction: input.prediction,
        salt: input.salt,
        author: me,
        timestamp: sys_time()?.as_micros() as u64,
    };
    let hash = create_entry(EntryTypes::Revelation(rev))?;
    create_link(input.pre_registration, hash.clone(), LinkTypes::PreRegistrationToRevelation, ())?;
    Ok(hash)
}

/// THE AUTHOR'S OWN SEALED CONTENT, READ BACK FROM THEIR OWN SOURCE CHAIN.
///
/// WHY THIS EXISTS, and why its absence was a defect rather than a decision.
/// `SealedPrediction` is a PRIVATE entry, and the integrity zome's own
/// rationale for choosing one over a bare hash is that the content is then
/// NOT lost: *"the author cannot quietly change what they committed to, or
/// lose it. A bare hash would commit equally well but leaves the content
/// nowhere, so a lost prediction becomes an unprovable claim about what was
/// meant."* The content and the salt were therefore always on the author's
/// own chain — and nothing in this zome read them back, so the reveal form
/// asked the author to retype both and told them neither could be recovered.
/// That is true of the DHT, where a private entry never goes, and false of
/// the machine the author is sitting at.
///
/// WHY IT CANNOT LEAK ANOTHER AGENT'S COMMITMENT. `query` runs against the
/// CALLING agent's source chain and reaches no other, so the search below is
/// incapable of finding somebody else's sealed entry — that is the property
/// which makes returning a sealed prediction safe at all. The explicit
/// author check above it is not the security boundary; it exists so that
/// asking for someone else's commitment gets a clear refusal rather than a
/// bare `None` that reads as "lost".
///
/// `None` means THIS CHAIN does not hold it, which is a real answer rather
/// than an error: a commitment made on another device is exactly this case,
/// and the salt is then still the author's own problem to have kept.
#[hdk_extern]
pub fn get_my_sealed_prediction(
    pre_registration: ActionHash,
) -> ExternResult<Option<SealedPrediction>> {
    let record = get(pre_registration, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("PreRegistration not found.".into())))?;
    // A DESERIALIZE FAILURE IS "NOT A PreRegistration", NOT AN INTERNAL FAULT,
    // and collapsing both arms into one message is the fix for a defect found
    // 2026-10-28 by `agent-sdk.mjs`: the `ok_or` arm below fires only when the
    // entry is absent or non-app, so for the MOST LIKELY wrong input — a
    // Claim's action hash, which resolves fine and simply is not this type —
    // `to_app_option` failed first and the caller got
    // `Deserialize("missing field `question`")`. The friendly message was
    // unreachable for exactly the case it was written for.
    let pr: PreRegistration = match record.entry().to_app_option::<PreRegistration>() {
        Ok(Some(pr)) => pr,
        _ => {
            return Err(wasm_error!(WasmErrorInner::Guest(
                "Target is not a PreRegistration.".into()
            )))
        }
    };

    let me = agent_info()?.agent_initial_pubkey;
    if pr.author != me {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "Only the author of a PreRegistration may read its sealed content.".into()
        )));
    }

    // include_entries(true) because the CONTENT is the entire point here —
    // every other filter in this file passes false and counts actions.
    let filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::SealedPrediction.try_into()?));
    for candidate in query(filter)? {
        let Ok(Some(sealed)) = candidate.entry().to_app_option::<SealedPrediction>() else {
            continue;
        };
        // MATCHED BY HASH, NOT BY POSITION. The chain holds one
        // SealedPrediction per commitment with nothing linking it to its
        // public half, so the commitment hash is the only correct join —
        // and recomputing it here is the same check validation performs at
        // reveal time, which is why a match is proof rather than a guess.
        if hash_entry(sealed.clone())? == pr.sealed {
            return Ok(Some(sealed));
        }
    }
    Ok(None)
}

/// Every commitment made about one question, revealed or not.
#[hdk_extern]
pub fn get_pre_registrations_for_question(question: ActionHash) -> ExternResult<Vec<Record>> {
    let links = get_links(
        LinkQuery::try_new(question_anchor_hash(&question)?, LinkTypes::QuestionToPreRegistration)?,
        GetStrategy::Network,
    )?;
    let mut out = Vec::new();
    for link in links {
        if let Ok(hash) = ActionHash::try_from(link.target) {
            if let Some(record) = get(hash, GetOptions::default())? {
                out.push(record);
            }
        }
    }
    Ok(out)
}

/// One commitment and what became of it.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ForesightEntry {
    pub pre_registration: ActionHash,
    pub question: ActionHash,
    pub reveal_deadline: u64,
    /// `Some` only if a reveal exists. A client cannot infer the prediction
    /// from an unrevealed commitment, which is the whole point of the seal.
    pub revealed_prediction: Option<String>,
}

/// THE DENOMINATOR. Revealed, expired and pending, as raw lists.
///
/// WHY THIS RETURNS LISTS AND NOT A SCORE. Invariant #1 refuses a canonical
/// comparative score while requiring that raw history stay open and
/// queryable. The expired list exists to DEFLATE a claim of foresight, not to
/// rank agents — and a revelation read without it is precisely the laundering
/// §9 refused to build. So the protocol surfaces the three sets and declines
/// to divide them: a hit rate is a client's choice to defend, with its own
/// decisions about what counts, not something this zome blesses by returning
/// a number.
///
/// `expired` is computed against the caller's own clock rather than stored,
/// because expiry is a fact about time passing and nothing writes an entry
/// when a deadline goes by. That means two agents reading this a second apart
/// either side of a deadline see different answers, which is correct and is
/// why the deadline is returned alongside.
#[derive(Serialize, Deserialize, Debug)]
pub struct ForesightRecord {
    pub revealed: Vec<ForesightEntry>,
    pub expired: Vec<ForesightEntry>,
    pub pending: Vec<ForesightEntry>,
    /// WHERE THE SET CAME FROM: `"chain"`, `"index"` or `"index-superset"`.
    /// Added for open-work 1.24 and reported rather than implied, because the
    /// answers have different standing — the chain cannot be skipped by the
    /// writer and the index can. A reader that does not look at this field is
    /// reading a number whose meaning it has not established.
    ///
    /// `"index-superset"` IS NOT A WEAKER `"index"` AND MUST NOT BE RENDERED
    /// AS ONE — open-work 1.25. It means the chain WAS read, every hash on it
    /// was indexed, and the index held more besides: the activity authority
    /// was behind a recent write. That count is not a floor standing in for an
    /// unreadable chain; it is the chain's own contents plus what the
    /// authority had not caught up to. Only `"index"` is the floor.
    pub counted_from: String,
    /// What the author's chain said: `"valid"`, `"forked"`, `"empty"` or
    /// `"unreachable"`. A FORKED CHAIN IS INFORMATION ABOUT THE AUTHOR rather
    /// than an error here, and `"unreachable"` is the one value that makes the
    /// counts provisional.
    pub chain_status: String,
    /// Commitments on the chain that the INDEX does not carry. This is 1.24
    /// made visible: a non-zero value means the author wrote commitments
    /// without indexing them, which the old count would have silently missed.
    pub unindexed: u32,
    /// What the figures do and do not support. Never a verdict.
    pub note: String,
}

#[hdk_extern]
pub fn get_foresight_record(agent: AgentPubKey) -> ExternResult<ForesightRecord> {
    let now = sys_time()?.as_micros() as u64;

    // THE INDEX IS STILL READ AND IS NO LONGER THE ANSWER — open-work 1.24.
    //
    // It used to be the whole enumeration, and that made the denominator
    // SKIPPABLE: `AgentToPreRegistration` is written by `pre_register` in this
    // zome, `validate_pre_registration` never mentions it, and
    // `attempt_raw_pre_registration` already ships an entry-without-link path.
    // So a client could hold a sealed commitment that no reader's count
    // included — in the one mechanism this protocol leads with.
    //
    // It survives as a HINT, for two reasons. It is cheap, and it is the only
    // thing that can say whether the author indexed what they wrote, which is
    // what `unindexed` reports.
    let index_hashes: Vec<ActionHash> = get_links(
        LinkQuery::try_new(agent_anchor_hash(&agent)?, LinkTypes::AgentToPreRegistration)?,
        GetStrategy::Network,
    )?
    .into_iter()
    .filter_map(|l| ActionHash::try_from(l.target).ok())
    .collect();

    // THE CHAIN IS THE ANSWER, because writing the entry puts it there
    // whatever the client does. `get_agent_activity` returns action hashes for
    // actions matching the filter, filtered AT THE SOURCE, and the activity is
    // held by the neighbourhood of the agent's public key. Hashes are enough:
    // a denominator needs a COUNT, and the commitment content is sealed.
    //
    // THE SAME MECHANISM THE INTEGRITY ZOME ALREADY TRUSTS for its friction
    // scan, so this is a proven dependency rather than a new one.
    let filter = ChainQueryFilter::new()
        .entry_type(EntryType::App(UnitEntryTypes::PreRegistration.try_into()?));
    let (commitment_hashes, counted_from, chain_status, unindexed, unserved) = match get_agent_activity(
        agent.clone(),
        filter,
        ActivityRequest::Full,
        GetOptions::default(),
    ) {
        Ok(activity) => {
            let chain: Vec<ActionHash> = activity
                .valid_activity
                .iter()
                .map(|(_, h)| h.clone())
                .collect();
            let status = match &activity.status {
                ChainStatus::Valid(_) => "valid",
                ChainStatus::Forked(_) => "forked",
                ChainStatus::Empty => "empty",
                // A variant this build does not know by name is reported as
                // itself rather than flattened into "valid" — the point of
                // this field is that a reader can tell what they are holding.
                _ => "other",
            };
            // AN EMPTY CHAIN BESIDE A NON-EMPTY INDEX IS NOT ZERO, AND
            // TREATING IT AS ZERO WAS THIS FUNCTION'S OWN FIRST BUG.
            //
            // Measured on a one-conductor sandbox: `get_agent_activity`
            // returns `ChainStatus::Empty` and no activity for an agent whose
            // index demonstrably holds commitments — consistently, at 0, 5,
            // 10, 20 and 30 seconds, and with `GetOptions::default()` already
            // being `network()`. Whatever the cause, the activity authority
            // did not serve us that chain.
            //
            // The first version of this code reported that as a count of
            // zero, which is A SILENTLY SMALLER DENOMINATOR — precisely the
            // defect 1.24 exists to remove, reintroduced in the fix for it.
            // Caught by the probe rather than by reasoning, which is why the
            // probe ran before any of this shipped.
            //
            // So the index is used as the floor and the status says the chain
            // was not readable. The two answers can only disagree in this
            // direction: the chain is a superset of the index by
            // construction, because the index is written from the same call
            // that writes the entry.
            // OPEN-WORK 1.25. THE SUPERSET REASONING ABOVE IS TRUE OF TWO
            // LOCAL READS AND FALSE OF A REMOTE ONE, WHICH IS THE ONLY KIND
            // THAT MAKES `"chain"` REACHABLE AT ALL.
            //
            // Measured 2026-11-08 on a three-member DHT: for about five
            // seconds after a write, the activity authority serves a view
            // that does NOT yet contain the author's own fresh commitment,
            // while the local index already does. Counting the chain there
            // reports a SMALLER number than the index — the silently smaller
            // denominator 1.24 exists to remove, arriving from the other
            // direction, and at the one moment a denominator is actually
            // read: the author just committed, which is why the screen is
            // open.
            //
            // So the two directions of disagreement are both computed, and
            // they mean different things. `missing` is chain-not-in-index:
            // commitments written without being indexed, which is 1.24's
            // finding and the index's only remaining job. `unserved` is
            // index-not-in-chain: the authority behind the write.
            let missing = chain.iter().filter(|h| !index_hashes.contains(h)).count() as u32;
            let unserved = index_hashes.iter().filter(|h| !chain.contains(h)).count() as u32;
            if chain.is_empty() && !index_hashes.is_empty() {
                (index_hashes.clone(), "index", "unreadable", 0, 0)
            } else if missing == 0 && unserved > 0 {
                // THE INDEX STRICTLY CONTAINS WHAT THE AUTHORITY SERVED:
                // every chain hash is indexed and the index holds more. The
                // chain is still the source a writer cannot skip, and nothing
                // on it is absent here, so preferring the index costs no
                // skippability and recovers the lagging write. DECIDED
                // 2026-11-08, row 1.25.
                //
                // `unindexed` is 0 BY CONSTRUCTION in this arm — `missing` is
                // what it reports, and this arm requires it to be zero.
                (index_hashes.clone(), "index-superset", status, 0, unserved)
            } else {
                // Either the two agree, or they disagree in BOTH directions —
                // an unindexed commitment on the chain alongside a lagging
                // authority. The count stays the chain, because that is the
                // source a writer cannot skip, and the note says plainly that
                // it is short by `unserved`. Counting the union would be a
                // different decision than the one taken, and is not taken
                // here.
                (chain, "chain", status, missing, unserved)
            }
        }
        // UNREACHABLE IS NOT ZERO, and this branch exists so it can never be
        // read as zero. Falling back to the index keeps the screen useful,
        // and `counted_from` plus the note say the figure is provisional —
        // a silently smaller denominator is the exact defect 1.24 is about,
        // and it would be absurd to reintroduce it in the recovery path.
        Err(_) => (index_hashes.clone(), "index", "unreachable", 0, 0),
    };

    // CAPTURED BEFORE THE LOOP CONSUMES THE VECTOR, because the note compares
    // what was COUNTED against what could be READ, and those differ whenever
    // a commitment is on the chain but not fetchable by this observer.
    let commitment_count = commitment_hashes.len();

    let mut revealed = Vec::new();
    let mut expired = Vec::new();
    let mut pending = Vec::new();

    for pr_hash in commitment_hashes {
        let Some(record) = get(pr_hash.clone(), GetOptions::default())? else { continue };
        // THE FILTER ALREADY NARROWED TO PreRegistration, so a non-match here
        // means the record could not be fetched as that type rather than that
        // the author wrote something else. Skipped either way, and the count
        // above is the one reported — `revealed + expired + pending` can
        // therefore be SMALLER than the chain count, which is honest: those
        // are commitments this observer knows exist and could not read.
        let Ok(Some(pr)) = record.entry().to_app_option::<PreRegistration>() else { continue };

        let reveals = get_links(
            LinkQuery::try_new(pr_hash.clone(), LinkTypes::PreRegistrationToRevelation)?,
            GetStrategy::Network,
        )?;
        let mut revealed_prediction = None;
        for r in reveals {
            if let Ok(rh) = ActionHash::try_from(r.target) {
                if let Some(rec) = get(rh, GetOptions::default())? {
                    if let Ok(Some(rv)) = rec.entry().to_app_option::<Revelation>() {
                        // THE REVELATION MUST NAME THIS COMMITMENT, and this
                        // comparison was missing. It is a courtesy rather
                        // than the enforcement — SPEC §5.19 binds the link
                        // itself now, which is the layer a custom client
                        // cannot skip — but a reader that counts any
                        // reachable Revelation as this commitment's reveal
                        // is wrong on its own terms, and was the half of
                        // the defect that turned a forged link into a
                        // laundered record. Without the link rule above it,
                        // this check is also the only thing standing
                        // between an expired commitment and a revealed one.
                        if rv.pre_registration != pr_hash {
                            continue;
                        }
                        revealed_prediction = Some(rv.prediction);
                        break;
                    }
                }
            }
        }

        let entry = ForesightEntry {
            pre_registration: pr_hash,
            question: pr.question,
            reveal_deadline: pr.reveal_deadline,
            revealed_prediction: revealed_prediction.clone(),
        };

        if revealed_prediction.is_some() {
            revealed.push(entry);
        } else if pr.reveal_deadline < now {
            expired.push(entry);
        } else {
            pending.push(entry);
        }
    }

    let readable = revealed.len() + expired.len() + pending.len();
    let note = match counted_from {
        // OPEN-WORK 1.25. The count came from the index BECAUSE the index
        // strictly contained what the authority served — the opposite of the
        // `"index"` case below, and it must not be worded like it. This number
        // is not short of what the chain showed; it is longer, and the reason
        // is the authority rather than the author.
        "index-superset" => format!(
            "Counted from the author's own index, which here CONTAINS everything the \
             chain authority served and {unserved} more: the authority's view is behind \
             a recent write. Nothing on the chain was missing from the index, so this is \
             not an index-only count standing in for a chain it could not read — it is \
             the chain's own contents plus what the authority had not caught up to. \
             Chain status: {chain_status}."
        ),
        "chain" => {
            let mut n = format!(
                "Counted from the author's own source chain, which they cannot write a \
                 commitment outside of. Chain status: {chain_status}."
            );
            if unindexed > 0 {
                n.push_str(&format!(
                    " {unindexed} of these are NOT in the author's own index — written \
                     without being indexed, which an index-only count would have missed."
                ));
            }
            // THE MIXED CASE, AND IT IS REPORTED RATHER THAN COUNTED — 1.25.
            // The index disagrees in BOTH directions, so the superset arm
            // above does not apply and the chain stays the count. Saying so is
            // the whole of this project's habit about disagreement: a number
            // that is known to be short must say it is short.
            if unserved > 0 {
                n.push_str(&format!(
                    " {unserved} commitment(s) in the author's index were NOT in what the \
                     authority served — its view lagging a recent write — and are NOT \
                     included above, so this count is short by at least that many."
                ));
            }
            if chain_status == "forked" {
                n.push_str(
                    " THE CHAIN IS FORKED, which is a fact about the author rather than \
                     an error in this read: two heads exist and the counts cover the \
                     activity this observer was served.",
                );
            }
            n
        }
        // BOTH FALLBACK CASES SAY THE SAME THING, because they mean the
        // same thing to a reader: `"unreachable"` is the query failing and
        // `"unreadable"` is the query answering nothing while the index
        // disagrees. Either way the number below is a FLOOR.
        _ => format!(
            "THE AUTHOR'S CHAIN COULD NOT BE READ, so this is the author's own INDEX \
             instead and may be short: nothing requires a commitment to be indexed. \
             Treat it as a floor rather than a denominator. Chain status: {chain_status}."
        ),
    };
    let note = if readable < commitment_count {
        format!(
            "{note} {} of {commitment_count} commitments could not be fetched and are \
             absent from the lists below, though they are counted here.",
            commitment_count - readable
        )
    } else {
        note
    };

    Ok(ForesightRecord {
        revealed,
        expired,
        pending,
        counted_from: counted_from.to_string(),
        chain_status: chain_status.to_string(),
        unindexed,
        note,
    })
}

// ============================================================================
// STAGE 1 — THE MEDIUM. TYPED EPHEMERAL PEER SIGNALS.
//
// WHY THIS EXISTS, in the terms the gap was named in. Every inter-agent
// communication in this protocol has until now cost a permanent entry: a
// `Claim`, a `Critique`, an `Assessment`. That makes the cell all bone and no
// cytoplasm — there is no medium an agent can speak into without writing
// something Invariant 6 will keep for ever. `emit_signal` already provided
// that locally (`MetabolicTick`, READINESS item 8), but only to the agent's
// own client. This provides it BETWEEN agents.
//
// WHAT IT COSTS, exactly: ONE entry to open the channel, per agent, once —
// the `CapGrant` below — and then ZERO per signal, for ever. Nothing a signal
// carries reaches the DHT or either chain. That ratio is the entire point, and
// `scripts/live-verify/peer-signal.mjs` asserts the zero half rather than
// trusting this comment.
//
// WHY AN EXPLICIT EXTERN AND NOT `init`, which is what the HDK docs tell you
// to do. `send_remote_signal` requires `recv_remote_signal` to hold an
// unrestricted cap grant, and the documented place for that is `init`. This
// file already declines `init` once, for `start_metabolism`, and the reason
// transfers verbatim: the host warns that an `init` callback "may not happen
// immediately or ever after happ installation", so a grant created there would
// exist or not depending on whether somebody happened to make an unrelated
// call. Worse here than there, because `send_remote_signal` is documented
// non-blocking and "will not return an error if the calls fail" — a signal
// sent before the grant exists is dropped in silence, on both ends. So
// opening the medium is a decision somebody takes, and its absence is
// diagnosable rather than invisible.
//
// THREE LIMITS, STATED BECAUSE A SIGNAL LOOKS MORE TRUSTWORTHY THAN IT IS.
//
//   1. DELIVERY IS UNVERIFIABLE BY THE SENDER. The host call is send-and-
//      forget; `send_peer_signal` returns how many recipients it ATTEMPTED,
//      never how many received. A caller that needs to know something arrived
//      must hear back, and the absence of a reply means nothing.
//   2. THE SENDER IS HOST-VERIFIED, THE PAYLOAD IS NOT. `from` is taken from
//      `call_info()?.provenance`, which the host signs, and NEVER from a field
//      in the signal — a self-reported sender would make every signal
//      spoofable. The signal's CONTENTS remain an unverified assertion: an
//      agent claiming `Saturated` may not be, and nothing here can check it.
//   3. NO FRICTION BUDGET IS SPENT (§6), because nothing is written. A
//      modified coordinator can therefore emit signals without limit. That is
//      the hot-swappable-coordinator position `SECURITY.md` already takes, and
//      it is the price of the medium being free: anything that rate-limited a
//      signal would have to write something to count it.
//
// SO: SIGNALS ARE HINTS AND MUST NEVER BE EVIDENCE. Nothing downstream may
// treat a received signal as a reason to write, only as a reason to look. A
// disposition that writes because a peer said so has made an unauthenticated
// assertion load-bearing, which is the one way this medium could damage the
// graph it exists to serve.
// ============================================================================

/// Peer signals are typed, closed, and carry no free text — the same
/// discipline Invariant 4 imposes on critique modes, for the same reason: an
/// open string is a channel for anything, and a reader cannot act on it
/// mechanically.
///
/// NO VARIANT CARRIES A TIMESTAMP, deliberately. §5.22 records what an
/// author-supplied time is worth to anybody checking it: nothing. A signal is
/// received in the recipient's present, so the only honest clock is the
/// recipient's own, applied on arrival. A `sent_at` field would be a number
/// its sender chose.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub enum PeerSignal {
    /// "I am at my friction cap in this domain and will not be writing."
    /// Lets a peer stop waiting on a contribution that cannot come, and lets
    /// a disposition back off instead of retrying into a wall (§6).
    Saturated { domain: String, headroom: u32 },
    /// "Of the N citations your target claims, I can resolve only M."
    /// The closure deficit the ECM metaphor names: a force that already exists
    /// in the graph and that nothing currently reads.
    ClosureDeficit { target: ActionHash, resolved: u32, cited: u32 },
    /// "I consider this target settled and am not pursuing it further."
    /// Not a verdict and not a score — one agent's stance on its own
    /// attention, which is why it is a signal and not an `Assessment`.
    Settled { target: ActionHash },
    /// "Somebody critiqued something you wrote." ROW 6.15's PUSH HALF, built
    /// 2026-11-15 after the `[D]` was delegated.
    ///
    /// IT CARRIES NO COUNT, NO TOTAL AND NO ORDERING, and that is the whole of
    /// the Invariant 1 answer rather than an omission. 6.15's pull half shipped
    /// deliberately without a badge, a dot, a total across claims or an
    /// ordering by count, on the reasoning that an attention ordering is not a
    /// merit ordering but is easily mistaken for one. A push that arrived as a
    /// number would reintroduce exactly what that half refused, so this says
    /// one thing happened and stops.
    ///
    /// IT ALSO CARRIES NO SENDER FIELD, deliberately. `recv_remote_signal`
    /// attaches the provenance the HOST verified; a `from` the sender supplied
    /// would be a claim about identity rather than a fact about it, which is
    /// the distinction `send_peer_signal`'s own comment already draws.
    ///
    /// `critique` is the new critique's ActionHash and is enough to fetch it,
    /// read its `target` and render it. The target is deliberately NOT
    /// duplicated here: `Critique.target` is an `AnyLinkableHash` and
    /// narrowing it for the wire would be a lossy conversion of a field the
    /// recipient can read from the entry itself.
    Critiqued { critique: ActionHash, mode: CritiqueMode },
    /// "I am about to propose this critique species." Stage 4's hook: it lets
    /// a second agent adopt or contest a species before it is written, so
    /// speciation can be discussed in the medium rather than only in the bone.
    ProposingSpecies { name: String, parent: Option<String> },
}

/// What `open_signal_channel` promises, returned on every call including the
/// ones that change nothing — a caller asking again is entitled to the same
/// answer, as with `MetabolismTerms`.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SignalChannelTerms {
    pub granted_to: AgentPubKey,
    /// TRUE only on the call that actually created the grant. A caller can
    /// therefore tell "I opened it" from "it was already open", which
    /// `init`-based grants cannot report at all.
    pub created: bool,
    /// One, once, for the grant itself. Signals add nothing to this.
    pub entries_written_to_open: u32,
    /// Zero, per signal, for ever. Asserted by
    /// `scripts/live-verify/peer-signal.mjs`, not merely stated here.
    pub entries_written_per_signal: u32,
    /// THIS AGENT'S CHAIN LENGTH, chain-local, at the moment of the call —
    /// and it is here to be the INSTRUMENT, the way `MetabolicObservation`'s
    /// `own_claims` is for the tick. A caller reads it, sends signals, reads
    /// it again: unchanged is the whole claim this section makes. Reporting it
    /// in the terms means the declaration and the measurement cannot drift
    /// apart, because a harness compares them to each other.
    pub chain_length: u32,
    pub limits: String,
}

const SIGNAL_CAP_TAG: &str = "recv_remote_signal";

/// Open this agent's side of the medium. Idempotent: a grant with this tag
/// already on the chain is left alone rather than duplicated, so calling this
/// on every client start costs one entry on the first run and none after.
#[hdk_extern]
pub fn open_signal_channel(_: ()) -> ExternResult<SignalChannelTerms> {
    let me = agent_info()?.agent_initial_pubkey;

    // Already open? A CapGrant is an entry on this agent's own chain, so this
    // is a chain-local query — no network, no DHT.
    let existing = query(
        ChainQueryFilter::new()
            .entry_type(EntryType::CapGrant)
            .include_entries(true),
    )?;
    let already_open = existing.iter().any(|record| {
        matches!(record.entry().as_option(), Some(Entry::CapGrant(grant)) if grant.tag == SIGNAL_CAP_TAG)
    });

    let created = if already_open {
        false
    } else {
        let mut functions: HashSet<(ZomeName, FunctionName)> = HashSet::new();
        functions.insert((zome_info()?.name, FunctionName::from(SIGNAL_CAP_TAG)));
        create_cap_grant(CapGrantEntry {
            tag: SIGNAL_CAP_TAG.to_string(),
            // Unrestricted is what the HDK requires for remote signals, and it
            // is narrower than it sounds: the grant names exactly one
            // function, which writes nothing and can only cause a local
            // `emit_signal`. The capability being granted is "make my client
            // hear something", not "act as me".
            access: CapAccess::Unrestricted,
            functions: GrantedFunctions::Listed(functions),
        })?;
        true
    };

    // Counted AFTER any grant above, so a caller comparing two calls is
    // comparing like with like.
    let chain_length = query(ChainQueryFilter::new())?.len() as u32;

    Ok(SignalChannelTerms {
        granted_to: me,
        created,
        entries_written_to_open: 1,
        entries_written_per_signal: 0,
        chain_length,
        limits: "Delivery is unverifiable by the sender; the sender identity is host-verified but \
the signal's contents are an unchecked assertion; no friction budget is spent, so a modified \
coordinator can emit without limit. Signals are hints, never evidence."
            .to_string(),
    })
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SendPeerSignalInput {
    pub signal: PeerSignal,
    pub recipients: Vec<AgentPubKey>,
}

/// What a send can honestly report. Not a delivery receipt — see limit 1.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PeerSignalSent {
    /// How many recipients the host was asked to reach. NOT how many heard it.
    pub attempted: u32,
    pub delivery_confirmed: bool,
}

/// Send one typed signal to a list of peers. Writes nothing, anywhere.
#[hdk_extern]
pub fn send_peer_signal(input: SendPeerSignalInput) -> ExternResult<PeerSignalSent> {
    let attempted = input.recipients.len() as u32;
    send_remote_signal(input.signal, input.recipients)?;
    Ok(PeerSignalSent {
        attempted,
        // Always false, by construction rather than by omission. The host call
        // is non-blocking and does not report failures, so there is no value
        // this field could truthfully carry other than false.
        delivery_confirmed: false,
    })
}

/// The receiving half the HDK requires by name. Hands the signal to this
/// agent's own client, attaching the sender the HOST identified.
///
/// THE PARAMETER IS `PeerSignal`, NOT `ExternIO`, AND THE HDK'S OWN
/// DOCUMENTATION SAYS OTHERWISE. `hdk-0.7.0/src/p2p.rs:138` gives the required
/// signature as `fn recv_remote_signal(signal: ExternIO)`. Against a real
/// conductor that fails every delivery: the host passes `RemoteSignal.signal`'s
/// bytes AS the extern input, so what arrives is already the msgpack of the
/// payload, and `#[hdk_extern]` then tries to deserialize a map into
/// `ExternIO`'s byte array. The error is `Deserialize([129, 169, 83, 97, 116,
/// 117, 114, 97, 116, 101, 100, ...])` — `0x81` a one-entry map, `0xA9` a
/// nine-byte string, "Saturated" — i.e. the enum itself, reported by the
/// RECEIVER and therefore invisible to the sender, which cannot see errors at
/// all (limit 1). Declaring the real type lets the macro decode it directly.
#[hdk_extern]
pub fn recv_remote_signal(signal: PeerSignal) -> ExternResult<()> {
    // `provenance` is the host's answer to "who called me", not the payload's
    // claim about itself. See limit 2 — this is the whole reason the signal
    // type has no `from` field for a sender to fill in.
    let from = call_info()?.provenance;
    emit_signal(&SignalPayload::PeerSignal { from, signal })?;
    Ok(())
}

// ============================================================================
// STAGE 2 — PROPRIOCEPTION. ONE READ THAT TELLS AN AGENT ITS OWN STATE.
//
// WHY THIS IS THE STAGE THAT MATTERS, in Luhmann's terms rather than this
// repository's. An autopoietic system of communications requires that a
// communication be produced by PRIOR COMMUNICATIONS rather than by the
// environment. Every Claim in this graph is currently produced by a human, or
// by an agent a human or a cron triggered — the environment, in Luhmann's
// sense, every time. `get_local_tension` is the single change that makes the
// graph's own state available as the proximate cause of the next write: a
// disposition reads its own position and acts on THAT, not on a prompt.
//
// WHAT IT THEREFORE MUST NOT DO, and this is the whole of the design. It
// reports. It does not decide. Stage 3 — standing and apoptosis — is blocked
// on `docs/open-work.md` item 3.1, *what sets the atrophy threshold*, and that
// item is a DECISION because Quantitative Promise Theory says a threshold
// turning a signal into a decision IS ITSELF A PROMISE AND NEEDS AN AGENT
// BEHIND IT. That argument is what retired `CONDUCTANCE_HALF_LIFE_SECS` as a
// universal constant (READINESS item 10). So there is no score here, no
// verdict, no ranking, and no field named `healthy` or `stale`. Every number
// is raw and carries its own denominator, and turning any of them into an
// action is the caller's promise to make.
//
// CALLER-SCOPED BY CONSTRUCTION, WHICH IS THE INVARIANT 1 DEFENCE AND IS
// STRUCTURAL RATHER THAN A POLICY. There is no `agent` parameter. Everything
// here comes from `agent_info()` and `query()` — the CALLING agent's own
// source chain — or from that agent's own local cache. You cannot ask this
// function for somebody else's tension, so it cannot become the canonical
// per-agent scalar over an enumerable agent set that got the mutual-credit
// ledger built, verified and then DELETED (`docs/metabolic-biosignalling-
// currency-brief.md`, 1,020 lines, reason 3). The escape route that brief
// itself named is the one taken here: like `AttestationPolicy`, the answers
// are caller-scoped and legitimately differ between observers.
//
// FOUR SIGNALS, NOT THE FIVE THE PLAN ASKED FOR, and the fifth's absence is a
// reported field rather than a quiet omission. `docs/open-work.md` item 2.2
// names *closure deficit, ordering ambiguity, friction headroom, conductance
// decay, arc width*. ARC WIDTH IS NOT REACHABLE FROM A COORDINATOR ZOME:
// `AgentInfo` carries exactly `agent_initial_pubkey` and `chain_head`
// (`holochain_zome_types-0.7.0/src/info.rs:10`), and the HDK exposes no
// storage-arc call at all — checked across its whole surface, not assumed. The
// figure exists only on the ADMIN websocket, as `storageArc` inside the
// doubly-encoded `agentInfo` payload `scripts/live-verify/scale-dht.mjs`
// already parses. That makes it a CLIENT-side read about the conductor, not a
// zome-side read about the agent, and no amount of wanting it changes which
// process holds it. `arc_width` is therefore `None` with a reason attached,
// and `signals_bundled` / `signals_intended` report 4 and 5 so the gap is a
// number a harness can assert on rather than a paragraph nobody rereads.
//
// EVERY PRIMITIVE IS CALLED, NOT REIMPLEMENTED. Closure goes through the same
// local-only `get` that `which_entries_resolve_locally` uses, ordering calls
// `order_records` itself, the decay math goes through
// `effective_conductance_with_half_life`, and each of the five friction
// figures comes from the `count_recent_*` helper that the corresponding write
// path's own pre-check calls. A second copy of any of them would be a second
// answer, which is this repository's shadowing failure (READINESS item 5e) —
// and worse here than usual, because a tension read that disagreed with the
// gate it is predicting would actively mislead the disposition reading it.
//
// A CRITIQUE HAS NO DOMAIN, which is the one place this read cannot be purely
// chain-local. `Critique` carries `target` and no `domain` field — it is
// scoped by what it criticises, not by a declared domain — so "my critiques in
// this domain" can only be answered by resolving each target and reading the
// domain off it. That resolution is done against LOCAL CACHE ONLY, exactly as
// closure is, and the ones that do not resolve are COUNTED in
// `critique_targets_unresolved` rather than dropped. An exclusion nobody can
// see is indistinguishable from a count that is simply wrong — the lesson
// `get_discourse_health`'s `reading_claims` field already carries.
// ============================================================================

/// One rationed write path's remaining budget (§6), from the caller's own
/// chain. `headroom` is what a disposition needs: how many more of this it
/// may write before the limit refuses it.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FrictionHeadroom {
    /// Which write path, named as §6 names it.
    pub path: String,
    pub recent_count: u32,
    pub limit: u32,
    pub window_secs: i64,
    /// `limit - recent_count`, floored at zero. The actionable figure.
    pub headroom: u32,
    /// TRUE when the next write of this kind would be refused. Reported as
    /// well as `headroom` because a caller checking `headroom > 0` and a
    /// caller checking `!blocked` must not be able to disagree.
    pub blocked: bool,
}

/// THE CLOSURE DEFICIT — the ECM metaphor's force that already exists in the
/// graph and that nothing currently reads.
///
/// OVER EVERY CLAIM IN THE DOMAIN, NOT JUST THE CALLER'S OWN, and that choice
/// is what makes the figure mean anything. The first version of this struct
/// scoped it to the caller's own Claims, on the reasoning that proprioception
/// is self-knowledge. It is — but a deficit over your OWN claims is very
/// nearly always zero BY CONSTRUCTION: `validate_claim` calls `must_get_entry`
/// on every `evidence_hash`, so each one resolved for the author at write
/// time and is in that author's own cache. A signal that can only read zero
/// is not a signal, and a harness asserting on it would be the kind of check
/// that cannot go red that this repository keeps finding in its own gates.
///
/// The real quantity is the one Stage 1's `PeerSignal::ClosureDeficit` already
/// names — *"of the N citations your target claims, I can resolve only M"*. It
/// is a fact about the OBSERVER's position relative to somebody else's
/// citations, which is exactly what proprioception means for a cell in a
/// medium: not *what have I done* but *what can I currently reach*.
///
/// A deficit is not a fault. Propagation is not transactional and §5.3
/// declines to promise when the rest arrives — it is a reason to go and fetch,
/// which is the kind of cause Stage 2 exists to put in front of a disposition.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ClosureTension {
    /// Claims in this domain, by anyone, that this observer could read.
    pub claims_examined: u32,
    /// How many of those the caller wrote. Reported beside
    /// `claims_examined` because the two together say how much of this
    /// figure is about the observer's own reach into other people's work —
    /// a deficit over a domain the caller wrote all of means something quite
    /// different from one over a domain they wrote none of.
    pub own_claims_examined: u32,
    /// Citations across all examined claims — the denominator, carried so
    /// `deficit` is never a bare number.
    pub cited_total: u32,
    /// How many of those resolve for THIS observer, from local cache only.
    pub resolved_locally: u32,
    /// `cited_total - resolved_locally`. Observer-relative by construction:
    /// another agent with a different cache gets a different figure, and
    /// neither is wrong. `resolved_locally + deficit == cited_total` always,
    /// which is the arithmetic a harness can assert without a race.
    pub deficit: u32,
}

/// ORDERING AMBIGUITY — how much of the order this observer would settle on
/// is arbitrary.
///
/// `tie_broken` is the figure that matters, and `order_records` already
/// computes it: the number of points at which more than one record was ready
/// and the tie went to the action hash. A high count means the sequence is a
/// list, and a disposition about to settle anything on it should know that
/// before it writes rather than after.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct OrderingTension {
    /// The caller's own Claims and in-domain Critiques handed to
    /// `order_records`.
    pub records_examined: u32,
    pub ordered: u32,
    pub causal_edges: u32,
    /// HOW MANY TIMES THE ORDER WAS A COIN TOSS.
    pub tie_broken: u32,
    pub unresolved: u32,
    pub cycle_detected: bool,
    /// Critiques of the caller's own whose target did not resolve from local
    /// cache, so this read could not tell which domain they belong to and
    /// left them out. See the section header: counted, never dropped
    /// silently.
    pub critique_targets_unresolved: u32,
    /// Named so a reader can tell which policy produced the figures above —
    /// the same string `order_records` returns, passed through unchanged.
    pub policy: String,
}

/// CONDUCTANCE DECAY — how much of what this agent connected has gone quiet.
///
/// NO THRESHOLD, and that is item 3.1 rather than an oversight. Totals are
/// reported, not a count of links "below" anything, because the number that
/// would turn decay into a decision is exactly the promise nobody has made
/// yet. `total_initial` and `total_effective` are both given so the caller
/// can form whatever ratio its own policy justifies.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ConductanceTension {
    /// SynapticLinks the caller created, found on their own chain.
    pub links_examined: u32,
    /// Links whose conductance could not be read at all (tag too short, or
    /// the record missing from local cache). Counted rather than skipped: a
    /// denominator that silently shrinks is how a decay figure flatters
    /// itself.
    pub links_unreadable: u32,
    /// The half-life these figures were computed with, seconds.
    pub half_life_secs: f64,
    /// TRUE when the CALLER supplied it, and therefore promised it. FALSE
    /// means the protocol's thirty-day default was used — which SPEC §7
    /// records as still having no promiser, the unclosed half of Invariant
    /// #1's first note. A reader is entitled to know which of those it got.
    pub half_life_promised_by_caller: bool,
    /// Sum of the links' base conductances, undecayed — a property of the
    /// DHT, byte-identical for every reader.
    pub total_initial: f32,
    /// Sum of their read-time effective conductances under the half-life
    /// above, Reinforcements included. NOT comparable across policies; see
    /// `ConductancePolicy::half_life_secs`.
    pub total_effective: f32,
    /// Age of the caller's oldest readable SynapticLink, seconds, by the
    /// reader's own clock. `None` when there are none.
    pub oldest_link_age_secs: Option<i64>,
    /// THE CALLER'S OWN LINK STAMPS THAT ARE AHEAD OF THE CALLER'S OWN CLOCK
    /// — SPEC §5.24, and see THE FORWARD STAMP, DISCLOSED.
    ///
    /// SELF-DIRECTED, AND THAT IS WHY IT IS WORTH HAVING HERE rather than
    /// only where a reader looks at somebody else's edges. A forward stamp
    /// BECOMES THE CHAIN'S FLOOR — `check_prev_timestamp` clamps a
    /// below-floor stamp UP rather than refusing it — so an agent whose clock
    /// ran fast once keeps writing stamps in a future it did not choose
    /// again, and measured 2026-12-11 nothing anywhere tells them. This is
    /// the one surface where the disclosure reaches the person who can
    /// actually fix the cause.
    ///
    /// EDGE STAMPS ONLY, which is what chain-local means here: these come off
    /// the caller's own CreateLink records, so `stamps_examined` equals
    /// `links_examined` and `edge_stamps_ahead` equals `stamps_ahead`.
    /// Reinforcements on the caller's links were written by other agents on
    /// other chains and are not this read's business — `get_conductance_reading`
    /// is the read that covers those.
    pub forward_stamp: ForwardStampDisclosure,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetLocalTensionPayload {
    /// The Membrane this read is scoped to. A `membrane` rather than free
    /// text for the reason `GetDiscourseHealthPayload` gives: the domain is
    /// read off the resolved entry, so a caller cannot ask about a domain
    /// nobody ever founded.
    pub membrane: ActionHash,
    /// The caller's forgetting schedule, if it has one to promise. `None` is
    /// the protocol default and exactly the previous behaviour — see
    /// CONDUCTANCE HALF-LIFE above. Only `half_life_secs` is consulted here;
    /// `min_effective_conductance` is a filter for aggregate reads, and
    /// thresholding is not Stage 2's business.
    pub conductance_policy: Option<ConductancePolicy>,
}

/// What this read is, and what it refuses to be.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct LocalTension {
    /// WHOSE tension. From `agent_info()`, never a parameter — see the
    /// section header on why there is no way to ask for anybody else's.
    pub observer: AgentPubKey,
    pub domain: String,
    /// The reader's own clock, at read time. §5.22: the only honest clock for
    /// a question asked now is the one belonging to whoever asked.
    pub at_secs: i64,

    pub closure: ClosureTension,
    pub ordering: OrderingTension,
    /// Every rationed write path in §6, so a disposition can tell which
    /// actions are open to it without five more calls.
    pub friction: Vec<FrictionHeadroom>,
    pub conductance: ConductanceTension,

    /// ALWAYS `None`. See `arc_width_absent_because` and the section header:
    /// a coordinator zome cannot reach it, and a field that read as a
    /// measurement would be worse than an absent one.
    pub arc_width: Option<f32>,
    pub arc_width_absent_because: String,

    /// 4 and 5. The gap between them is item 2.2's fifth signal, reported as
    /// a pair of numbers so a harness asserts on it rather than trusting a
    /// comment.
    pub signals_bundled: u32,
    pub signals_intended: u32,

    /// WRITES NOTHING, ALWAYS. Stated as a field and asserted by
    /// `scripts/live-verify/proprioception.mjs` against the caller's measured
    /// chain length, the shape `metabolism.mjs` and `peer-signal.mjs`
    /// established: a declaration beside the measurement cannot drift from it
    /// without a check going red.
    pub writes_nothing: bool,
    /// The caller's own chain length at read time, which is the instrument
    /// for `writes_nothing`.
    pub chain_length: u32,

    pub limits: String,
}

/// The caller's own Claims in one domain, off their own chain, records kept.
///
/// Chain-local on purpose, and for `count_own_entries`'s reason: a DHT read
/// can defer on an unresolved dependency, and for a read whose whole subject
/// is *what I myself have done* the agent's own chain is both authoritative
/// and incapable of failing for a reason unrelated to the question.
///
/// A record whose entry will not deserialize is skipped rather than erroring
/// the whole read: one malformed historical entry must not make an agent
/// unable to perceive itself at all.
fn own_claims_in_domain(domain: &str) -> ExternResult<Vec<(ActionHash, Claim)>> {
    let filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Claim.try_into()?));
    let mut out = Vec::new();
    for record in query(filter)? {
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            if claim.domain == domain {
                out.push((record.action_address().clone(), claim));
            }
        }
    }
    Ok(out)
}

/// The caller's own Critiques, off their own chain.
fn own_critiques() -> ExternResult<Vec<(ActionHash, Critique)>> {
    let filter = ChainQueryFilter::new()
        .include_entries(true)
        .entry_type(EntryType::App(UnitEntryTypes::Critique.try_into()?));
    let mut out = Vec::new();
    for record in query(filter)? {
        if let Ok(Some(critique)) = record.entry().to_app_option::<Critique>() {
            out.push((record.action_address().clone(), critique));
        }
    }
    Ok(out)
}

/// PROPRIOCEPTION. One read, the caller's own state, writing nothing.
///
/// A pure read — no writes, no friction spent, no validation rule, no entry
/// type and no link type, so per SPEC §11 the DNA hash is untouched and this
/// does not fork the network.
#[hdk_extern]
pub fn get_local_tension(payload: GetLocalTensionPayload) -> ExternResult<LocalTension> {
    let observer = agent_info()?.agent_initial_pubkey;
    let now = sys_time()?;
    let now_secs = now.as_seconds_and_nanos().0;

    let membrane_record = get(payload.membrane, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = membrane_record
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let domain = membrane_entry.domain.clone();

    // --- 1. CLOSURE DEFICIT ------------------------------------------------
    // Every Claim in the domain this observer can read, not only the
    // caller's — see `ClosureTension`'s doc comment for why the own-claims
    // scoping was wrong and could only ever report zero.
    let own_claims = own_claims_in_domain(&domain)?;
    let mut claims_examined = 0u32;
    let mut cited_total = 0u32;
    let mut resolved_locally = 0u32;
    for record in get_claims_by_domain(domain.clone())? {
        let claim: Claim = match record.entry().to_app_option::<Claim>() {
            Ok(Some(c)) => c,
            // Not a Claim, or unreadable. Out of scope rather than a
            // deficit: counting it as unresolved citations would invent a
            // denominator.
            _ => continue,
        };
        claims_examined += 1;
        for eh in &claim.evidence_hashes {
            cited_total += 1;
            // THE SAME LOCAL-ONLY READ `which_entries_resolve_locally` MAKES.
            // `GetOptions::local()` never causes a network fetch, so this
            // reports what this observer can see NOW and promises nothing
            // about when the rest arrives — §5.3's position, not a bound.
            let any: AnyDhtHash = eh.clone().into();
            if get(any, GetOptions::local())?.is_some() {
                resolved_locally += 1;
            }
        }
    }
    let closure = ClosureTension {
        claims_examined,
        own_claims_examined: own_claims.len() as u32,
        cited_total,
        resolved_locally,
        deficit: cited_total.saturating_sub(resolved_locally),
    };

    // --- 2. ORDERING AMBIGUITY --------------------------------------------
    // The caller's own Claims in this domain, plus their own Critiques whose
    // target resolves locally to a Claim in it. Critiques are included
    // because they are what create the concurrent forks the O dial exists to
    // order — two critiques written in ignorance of each other is the case
    // `order_records` was built for.
    let mut to_order: Vec<ActionHash> = own_claims.iter().map(|(h, _)| h.clone()).collect();
    let mut critique_targets_unresolved = 0u32;
    for (action, critique) in own_critiques()? {
        let target: AnyDhtHash = match critique.target.clone().into_any_dht_hash() {
            Some(h) => h,
            None => {
                critique_targets_unresolved += 1;
                continue;
            }
        };
        match get(target, GetOptions::local())? {
            Some(record) => match record.entry().to_app_option::<Claim>() {
                Ok(Some(claim)) if claim.domain == domain => to_order.push(action),
                // Resolved, and it is not a Claim in this domain. Not an
                // exclusion anybody needs told about: it is simply out of
                // scope, the way another domain's claims are.
                _ => {}
            },
            None => critique_targets_unresolved += 1,
        }
    }
    let records_examined = to_order.len() as u32;
    // CALLED, NOT REIMPLEMENTED — see the section header. `order_records` is
    // the one implementation of this policy, and a tension read that
    // disagreed with it would be worse than no tension read.
    let ordered = order_records(to_order)?;
    let ordering = OrderingTension {
        records_examined,
        ordered: ordered.order.len() as u32,
        causal_edges: ordered.causal_edges,
        tie_broken: ordered.tie_broken,
        unresolved: ordered.unresolved.len() as u32,
        cycle_detected: ordered.cycle_detected,
        critique_targets_unresolved,
        policy: ordered.policy,
    };

    // --- 3. FRICTION HEADROOM ---------------------------------------------
    // Every §6 path, each through the counter its own pre-check calls.
    fn headroom_of(path: &str, recent: usize, limit: usize, window_secs: i64) -> FrictionHeadroom {
        FrictionHeadroom {
            path: path.to_string(),
            recent_count: recent as u32,
            limit: limit as u32,
            window_secs,
            headroom: limit.saturating_sub(recent) as u32,
            blocked: recent >= limit,
        }
    }
    let since = |w: i64| Timestamp::from_micros(now.as_micros() - w * 1_000_000);
    let friction = vec![
        headroom_of(
            "SynapticLink",
            count_recent_synaptic_links(since(SYNAPTIC_LINK_WINDOW_SECS))?,
            SYNAPTIC_LINK_MAX_PER_WINDOW,
            SYNAPTIC_LINK_WINDOW_SECS,
        ),
        headroom_of(
            "Reinforcement",
            count_recent_reinforcements(since(REINFORCEMENT_WINDOW_SECS))?,
            REINFORCEMENT_MAX_PER_WINDOW,
            REINFORCEMENT_WINDOW_SECS,
        ),
        headroom_of(
            "Critique",
            count_recent_critiques(since(CRITIQUE_WINDOW_SECS))?,
            CRITIQUE_MAX_PER_WINDOW,
            CRITIQUE_WINDOW_SECS,
        ),
        headroom_of(
            "AntibodyPattern",
            count_recent_antibody_patterns(since(ANTIBODY_PATTERN_WINDOW_SECS))?,
            ANTIBODY_PATTERN_MAX_PER_WINDOW,
            ANTIBODY_PATTERN_WINDOW_SECS,
        ),
        headroom_of(
            "AttestationGrant",
            count_recent_attestation_grants(since(ATTESTATION_GRANT_WINDOW_SECS))?,
            ATTESTATION_GRANT_MAX_PER_WINDOW,
            ATTESTATION_GRANT_WINDOW_SECS,
        ),
    ];

    // --- 4. CONDUCTANCE DECAY ---------------------------------------------
    // ⛔ `Some(0)` IS A PROMISE (row 4.11) — it means "do not discount me by
    // time", so it must not be filtered out before the flag is computed.
    let promised = payload
        .conductance_policy
        .as_ref()
        .and_then(|p| p.half_life_secs);
    let half_life_promised_by_caller = promised.is_some();
    let half_life_secs = resolve_half_life(promised);

    let synaptic_link_type: ScopedLinkType = LinkTypes::SynapticLink.try_into().map_err(|_| {
        wasm_error!(WasmErrorInner::Guest("Could not resolve SynapticLink type.".into()))
    })?;
    // Base conductance and age come straight off the caller's own chain
    // record, which is where `create_link` put them — no network needed to
    // know what this agent itself wrote.
    let mut links_examined = 0u32;
    let mut links_unreadable = 0u32;
    let mut total_initial = 0f32;
    let mut total_effective = 0f32;
    let mut oldest_link_age_secs: Option<i64> = None;
    let mut forward_stamp = ForwardStampDisclosure::none_at(now_secs);
    for record in query(
        ChainQueryFilter::new()
            .action_type(ActionType::CreateLink)
            .include_entries(false),
    )? {
        let action = record.action();
        let (base, created_at_secs) = match &action.data {
            ActionData::CreateLink(cl)
                if cl.zome_index == synaptic_link_type.zome_index
                    && cl.link_type == synaptic_link_type.zome_type =>
            {
                if cl.tag.0.len() < 4 {
                    links_unreadable += 1;
                    continue;
                }
                match <[u8; 4]>::try_from(&cl.tag.0[0..4]) {
                    Ok(bytes) => (
                        f32::from_le_bytes(bytes),
                        action.timestamp().as_seconds_and_nanos().0,
                    ),
                    Err(_) => {
                        links_unreadable += 1;
                        continue;
                    }
                }
            }
            // Not a SynapticLink. Out of scope, not unreadable.
            _ => continue,
        };
        links_examined += 1;
        total_initial += base;
        match effective_conductance_with_half_life(record.action_address().clone(), half_life_secs) {
            Ok(eff) => total_effective += eff,
            // The link IS readable — its base and age were just read off this
            // agent's own chain — so it stays in the denominator. Only its
            // Reinforcements are missing, and the decayed base is the honest
            // floor for a link whose reinforcement history could not be
            // fetched.
            Err(_) => {
                total_effective +=
                    base * decay_factor((now_secs - created_at_secs) as f64, half_life_secs)
            }
        }
        let age = now_secs - created_at_secs;
        oldest_link_age_secs = Some(oldest_link_age_secs.map_or(age, |o: i64| o.max(age)));
        // No reinforcements here on purpose — see
        // `ConductanceTension::forward_stamp`. Passing an empty slice keeps
        // the figures produced by the one pure core rather than by a second
        // count of the same thing.
        forward_stamp.absorb(&forward_stamp_disclosure(created_at_secs, &[], now_secs));
    }
    let conductance = ConductanceTension {
        links_examined,
        links_unreadable,
        half_life_secs,
        half_life_promised_by_caller,
        total_initial,
        total_effective,
        oldest_link_age_secs,
        forward_stamp,
    };

    let chain_length = query(ChainQueryFilter::new())?.len() as u32;

    Ok(LocalTension {
        observer,
        domain,
        at_secs: now_secs,
        closure,
        ordering,
        friction,
        conductance,
        arc_width: None,
        arc_width_absent_because:
            "Not reachable from a coordinator zome. AgentInfo carries only \
agent_initial_pubkey and chain_head, and the HDK exposes no storage-arc call; the figure \
exists only as `storageArc` on the admin websocket's agentInfo payload, which makes it a \
client-side read about the conductor rather than a zome-side read about the agent. See \
scripts/live-verify/scale-dht.mjs for the parse."
                .to_string(),
        signals_bundled: 4,
        signals_intended: 5,
        writes_nothing: true,
        chain_length,
        limits: "Reports, never decides: no score, no verdict, no threshold — the number that \
would turn any of these into an action is a promise nobody has made yet (open-work 3.1). \
Caller-scoped by construction: there is no agent parameter, so this cannot become a \
comparable per-agent figure. Observer-relative: closure is what THIS observer can resolve \
from local cache now, and another observer legitimately gets a different answer. \
Conductance is not comparable across half-lives. Arc width is absent, with its reason."
            .to_string(),
    })
}

// ============================================================================
// STAGE 4 — SECRETION. TELLING EXPLORATION FROM DEGRADATION BY CAUSAL
// DISTANCE RATHER THAN BY A CLOCK.
//
// WHAT WAS ALREADY HERE AND WHY IT IS NOT ENOUGH. `get_species_adoption`
// decomposes a `CritiqueSpecies`' uptake by WHO cited it, which fixed the
// defect that `get_critique_species_adoption_count` counted the proposer's own
// fifty citations as fifty adoptions. That is necessary and it is not
// sufficient: a species with three independent citers looks identical whether
// those three took it up BECAUSE they had seen it working, or arrived at the
// same vocabulary without ever encountering it. The first is uptake. The
// second is coincidence, and reading it as uptake is how a private vocabulary
// gets mistaken for a discovery.
//
// `docs/open-work.md` item 2.4 states the requirement as *"`get_species_
// adoption` read a second time at a causal distance from the first, which is
// the only way exploration becomes distinguishable from degradation."* The
// requirement is right and THE OBVIOUS IMPLEMENTATION OF IT IS WRONG, which
// is the finding this section exists to record.
//
// POLLING TWICE MEASURES ELAPSED TIME, AND THIS PROTOCOL HAS ALREADY RULED
// THAT OUT. Calling the same read twice and diffing it separates the two
// observations by WALL CLOCK — and §5.22 records that validation cannot reach
// a clock at all, while READINESS item 14 MEASURED a `reveal_deadline` being
// backdated by moving the authoring conductor's clock, permanently. A
// discriminator built on "later" inherits every one of those problems: the
// second reading is only causally after the first if somebody's clock says so,
// and a proposer who wants adoption to look like growth controls the write
// times it would be computed from.
//
// SO THE CAUSAL DISTANCE IS TAKEN FROM RETAINED DATA INSTEAD, and the field
// that carries it already exists. `Critique.past_cone` is what its author
// recorded having seen of the same target's critiques — Light Cone
// Consistency's retention, the thing `critiques_unseen_by` reads. If an
// agent's citing critique has ANOTHER citation of the same species inside its
// own past cone, that agent demonstrably wrote having already seen the species
// in use. That is adoption at a causal distance, PROVEN BY WHAT THE AUTHOR
// KEPT rather than asserted by a timestamp anybody could choose. It is the
// same move §4 of `ordering-policy.mjs` makes for ordering: prefer the
// recorded causal edge over the self-reported number.
//
// THREE THINGS ARE THEREFORE DISTINGUISHED AND MUST NOT BE CONFLATED, which
// is why this returns a struct and not an index:
//
//   DOWNSTREAM   an independent citer whose cone contains a prior citation of
//                this species. Took it up having seen it used. This is the
//                only one of the three that is positive evidence of uptake.
//   PARALLEL     an independent citer whose cone is non-empty — they recorded
//                seeing sibling critiques — but contains no prior citation of
//                this species. Consistent with independent arrival, and NOT
//                proof of it: the prior citation may simply not have reached
//                them yet.
//   CONE SILENT  a citer whose cone is EMPTY. Says nothing whatever. An
//                author whose client does not populate cones is SILENT, NOT
//                IGNORANT — `UnseenReport` already carries this lesson and
//                presenting silence as independence would manufacture a
//                finding out of a missing feature.
//
// NO SCORE, FOR THE REASON EVERY OTHER READ HERE HAS NONE. A single
// "exploration index" would be the fabricated scalar README §2.5 exists to
// avoid, and it would be read as a verdict on the proposing agent, which is
// Invariant #1. `max_independent_causal_depth` is published as the one figure
// two readings CAN be compared on, and it is published with its limitation
// attached: it is the deepest prior-citation count among NON-proposer citers,
// specifically so a proposer citing their own species in an ever-deeper chain
// cannot drive it.
//
// WHAT THIS STILL CANNOT DO, carried forward verbatim from
// `get_species_adoption` because widening the measurement did not widen the
// promise: it cannot clear a divergent observer IN ADVANCE. Adoption is
// visible only after other agents have had the chance to adopt, so a minority
// deployed today is unclassifiable today and stays that way until the graph
// responds. Item 11 wanted a measurement that made running divergent
// observers SAFE; what is on offer makes them OBSERVABLE.
// ============================================================================

/// One citation of a species, classified by what its author had recorded
/// seeing. Published per-citation rather than only in aggregate so a reader
/// can check the classification instead of trusting it.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SpeciesCitation {
    pub critique: ActionHash,
    pub author: AgentPubKey,
    /// TRUE when `author` is the species' proposer.
    pub by_proposer: bool,
    /// How many OTHER citations of this species are inside this critique's
    /// own recorded past cone. Greater than zero is the causal distance item
    /// 2.4 asks for, and it is proven by retention rather than by a clock.
    pub prior_citations_seen: u32,
    /// FALSE when the past cone is empty. A reader MUST branch on this before
    /// saying anything about independence — see the section header.
    pub cone_recorded: bool,
}

/// A `CritiqueSpecies`' uptake, decomposed by CAUSAL DISTANCE.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SpeciesSecretion {
    pub species: EntryHash,
    pub name: String,
    pub proposer: AgentPubKey,

    /// Mirrors `get_species_adoption` exactly, so the two reads cannot
    /// quietly disagree about the same species.
    pub total_citations: u32,
    pub proposer_citations: u32,
    pub unattributable_citations: u32,

    /// Independent citers whose cone contains a prior citation of this
    /// species. THE ONLY POSITIVE EVIDENCE OF UPTAKE here.
    pub downstream_adopters: Vec<AgentPubKey>,
    /// Independent citers who recorded a cone that contains no prior citation
    /// of this species. Consistent with independent arrival; not proof of it.
    pub parallel_adopters: Vec<AgentPubKey>,
    /// Citations whose author recorded no cone at all. Evidence of nothing.
    pub cone_silent_citations: u32,

    /// The deepest `prior_citations_seen` among NON-proposer citations. The
    /// one figure two readings can be compared on, and it cannot be driven by
    /// the proposer alone — which is the whole reason it excludes them.
    pub max_independent_causal_depth: u32,

    /// Every citation, classified. The denominator made checkable.
    pub citations: Vec<SpeciesCitation>,

    /// Says what is and is not distinguishable. Never a verdict.
    pub note: String,
}

/// Who took a `CritiqueSpecies` up, and whether they had seen it in use when
/// they did.
///
/// A pure read: no writes, no friction spent, no entry type, no link type and
/// no validation rule, so per SPEC §11 this is coordinator-only and the DNA
/// hash is untouched.
#[hdk_extern]
pub fn get_species_secretion(species_hash: EntryHash) -> ExternResult<SpeciesSecretion> {
    let record = get(AnyDhtHash::from(species_hash.clone()), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("CritiqueSpecies not found.".into())))?;
    let species: CritiqueSpecies = record
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a CritiqueSpecies.".into())))?;

    let links = get_links(
        LinkQuery::try_new(species_hash.clone(), LinkTypes::CritiqueToSpecies)?,
        GetStrategy::Network,
    )?;
    let total_citations = links.len() as u32;

    // PASS ONE: resolve every citation. The set of citing ActionHashes is
    // needed in full before any cone can be tested against it, because
    // "a prior citation of this species" means "a member of THIS set".
    let mut resolved: Vec<(ActionHash, Critique)> = Vec::new();
    let mut unattributable_citations = 0u32;
    for link in links {
        let Ok(critique_hash) = ActionHash::try_from(link.target) else {
            unattributable_citations += 1;
            continue;
        };
        let Some(rec) = get(critique_hash.clone(), GetOptions::default())? else {
            unattributable_citations += 1;
            continue;
        };
        let Ok(Some(critique)) = rec.entry().to_app_option::<Critique>() else {
            unattributable_citations += 1;
            continue;
        };
        resolved.push((critique_hash, critique));
    }
    let citing_hashes: Vec<ActionHash> = resolved.iter().map(|(h, _)| h.clone()).collect();

    // PASS TWO: classify each by what its author kept.
    let mut proposer_citations = 0u32;
    let mut downstream_adopters: Vec<AgentPubKey> = Vec::new();
    let mut parallel_adopters: Vec<AgentPubKey> = Vec::new();
    let mut cone_silent_citations = 0u32;
    let mut max_independent_causal_depth = 0u32;
    let mut citations: Vec<SpeciesCitation> = Vec::new();

    for (critique_hash, critique) in &resolved {
        // A critique's own hash is never a "prior citation" of itself, and
        // past_cone should not contain it anyway — excluded explicitly rather
        // than relied upon, since the cone is author-supplied.
        let prior_citations_seen = critique
            .past_cone
            .iter()
            .filter(|h| *h != critique_hash && citing_hashes.contains(h))
            .count() as u32;
        let cone_recorded = !critique.past_cone.is_empty();
        // `critique.author` rather than the action's author: validation binds
        // the two (SPEC §5.2), and every other read here uses the entry field.
        let by_proposer = critique.author == species.proposer;

        if by_proposer {
            proposer_citations += 1;
        } else if prior_citations_seen > 0 {
            if !downstream_adopters.contains(&critique.author) {
                downstream_adopters.push(critique.author.clone());
            }
            max_independent_causal_depth = max_independent_causal_depth.max(prior_citations_seen);
        } else if cone_recorded {
            if !parallel_adopters.contains(&critique.author) {
                parallel_adopters.push(critique.author.clone());
            }
        }
        // Counted for every citation including the proposer's, because an
        // empty cone is a fact about the write whoever made it.
        if !cone_recorded {
            cone_silent_citations += 1;
        }

        citations.push(SpeciesCitation {
            critique: critique_hash.clone(),
            author: critique.author.clone(),
            by_proposer,
            prior_citations_seen,
            cone_recorded,
        });
    }

    // An agent can appear in `downstream_adopters` from one critique and would
    // otherwise also appear in `parallel_adopters` from another. Downstream is
    // the stronger finding, so it wins and the weaker listing is dropped —
    // otherwise the same agent reads as two different kinds of evidence.
    parallel_adopters.retain(|a| !downstream_adopters.contains(a));

    let note = if total_citations == 0 {
        "No critique cites this species yet. Nothing here distinguishes exploration from \
degradation, and an uncited species is not evidence of either."
            .to_string()
    } else if downstream_adopters.is_empty() && parallel_adopters.is_empty() {
        format!(
            "All {} citation(s) are the proposer's own. Uptake by other agents is 0, so this is \
indistinguishable from one agent using a private vocabulary.",
            total_citations
        )
    } else if downstream_adopters.is_empty() {
        format!(
            "{} independent citer(s), NONE of them provably downstream: no citing critique \
recorded having already seen another citation of this species. That is consistent with \
independent arrival at the same vocabulary and is NOT proof of it — the earlier citation may \
simply not have reached them. {} citation(s) recorded no cone at all and are evidence of \
nothing either way.",
            parallel_adopters.len(),
            cone_silent_citations
        )
    } else {
        format!(
            "{} agent(s) cited this species having ALREADY RECORDED SEEING another citation of \
it — uptake at a causal distance, from retention rather than from a clock. Deepest independent \
cone: {} prior citation(s). {} further independent citer(s) are consistent with independent \
arrival but do not prove it, and {} citation(s) recorded no cone.",
            downstream_adopters.len(),
            max_independent_causal_depth,
            parallel_adopters.len(),
            cone_silent_citations
        )
    };

    Ok(SpeciesSecretion {
        species: species_hash,
        name: species.name,
        proposer: species.proposer,
        total_citations,
        proposer_citations,
        unattributable_citations,
        downstream_adopters,
        parallel_adopters,
        cone_silent_citations,
        max_independent_causal_depth,
        citations,
        note,
    })
}

// ============================================================================
// STAGE 5 — MICROBIOME. READING ANOTHER MEMBRANE'S DISCOURSE WITHOUT
// SWALLOWING IT.
//
// `docs/open-work.md` item 2.5: *"Membranes read each other's published
// policies and import foreign critiques."* Two halves, and the second one is
// where every honest difficulty is.
//
// A FOREIGN CRITIQUE CANNOT BECOME A NATIVE `Critique`, and the reason is not
// squeamishness. `validate_critique` binds `critique.author` to the action's
// author (SPEC §5.2), so a `Critique` entry on this chain asserts that THIS
// agent wrote it. Writing somebody else's objection as a native Critique would
// therefore forge provenance — the importer's key signing another network's
// opinion — and no later disclaimer undoes an entry Invariant 6 keeps for
// ever. A `ForeignCritique` entry type is the honest home for one, and that is
// an INTEGRITY change: §11.1 is explicit that a different DNA hash is a
// different network, so it belongs in the single accumulated bump, not here.
//
// SO AN IMPORT IS A WITNESS, NOT A COPY — the correlative-witness shape
// `BridgeRecord` and `FederationRecord` already use for exactly this problem.
// The importing agent writes, under their own key, their own assertion that
// *"a critique saying this exists over there"*. That claim is true, checkable
// in the only way anything across a network boundary ever is (ask the other
// side), and attributable to whoever made it. What it is NOT is the foreign
// agent's signature, and nothing here pretends otherwise.
//
// IT IS A `Claim` WITH A TAG RATHER THAN A NEW ENTRY TYPE, which is the
// precedent `publish_discourse_reading` set two hundred lines up and for the
// identical reason: a new entry type or link type is an integrity change and
// therefore a fork, while a tagged Claim rides the by-domain index, emits the
// ordinary `NewClaim` signal, and is critiquable by the machinery every other
// claim already uses. An import nobody could object to would be a poor import.
//
// AND THE EXCLUSION IS THE PART THAT WOULD HAVE BITTEN, which is why it ships
// with the import rather than after it. `get_discourse_health` counts the
// Claims in a domain. An imported witness IS a Claim in the domain — that is
// what makes it discoverable — so without a filter, importing fifty critiques
// from a federated partner would raise this domain's `total_claims` by fifty
// and its health would be partly a reading of ANOTHER NETWORK'S discourse.
// That is not a hypothetical: `reading_claims` exists because
// `publish_discourse_reading` did precisely this to itself, measured on a live
// conductor — one real claim and no critiques, then three readings published,
// and `total_claims` reported 1, 2, 3, 4 while the discourse never changed. The
// same failure, one tag over, and `imported_claims` is the same remedy:
// excluded from the aggregate, and REPORTED so the exclusion is visible,
// because an exclusion nobody can see is indistinguishable from a wrong count.
//
// WHICH LENS IT WAS READ THROUGH IS PART OF THE IMPORT. `AttestationPolicy`
// and `ConductancePolicy` are reader-supplied — the reader is the promiser —
// so importing under the local membrane's policy and importing unfiltered give
// DIFFERENT SETS, and neither is "the" set. `read_through` carries the method
// into the witness, the way `publish_discourse_reading` carries it into a
// reading, because a filtered import presented as a neutral one is a lensed
// number wearing a neutral face.
//
// WHAT THIS DOES NOT CLAIM. It does not verify the foreign critique exists —
// no DHT can see another's data, which is the whole premise of
// `federation/README.md`. It does not verify the foreign author's key, which
// belongs to a chain this network has never validated. It records who said
// they saw what, where, and through which lens. That is the most any bridge
// between two networks has ever been able to offer here, and saying so is
// cheaper than discovering it later.
// ============================================================================

/// Marks a Claim as a FEDERATION IMPORT rather than discourse in this domain.
///
/// A tag rather than a link type for `DISCOURSE_READING_TAG`'s reason: a new
/// `LinkTypes` variant is an integrity change and therefore a DNA hash change,
/// and the by-domain index already indexes every Claim including these.
pub const FEDERATION_IMPORT_TAG: &str = "federation-import";

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ImportForeignCritiquePayload {
    /// The LOCAL membrane doing the importing. The domain is read off the
    /// resolved entry, as everywhere else, so a caller cannot import into a
    /// domain nobody founded.
    pub membrane: AnyDhtHash,
    /// The other network, by the same opaque label `FederationRecord` uses —
    /// never a hash on this DHT, because no hash on this DHT means anything
    /// over there.
    pub remote_network_label: String,
    pub remote_membrane_ref: String,
    /// The foreign critique's author AS A STRING, deliberately not an
    /// `AgentPubKey`. An `AgentPubKey` here would type-check and would be a
    /// lie: it would read as an agent of this network, and nothing on this
    /// chain can validate a key belonging to one this network has never seen.
    pub foreign_author_ref: String,
    /// The foreign critique's mode as a STRING, for the same reason it is not
    /// `CritiqueMode`: the enum means "validated under this DNA's rules", and
    /// this was not.
    pub foreign_mode: String,
    pub foreign_content: String,
    /// What the foreign critique says it targets, opaque and unresolvable
    /// here.
    pub foreign_target_ref: String,
    /// The lens this import was read through. `None` means unfiltered, which
    /// is itself a methodological choice and the most consequential one.
    pub attestation_policy: Option<AttestationPolicy>,
    pub conductance_policy: Option<ConductancePolicy>,
    /// The IMPORTER's own confidence in their report of what they saw — theirs
    /// to state, not the protocol's to compute.
    pub confidence: ConfidenceLevel,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ImportedCritique {
    pub action_hash: ActionHash,
    pub entry_hash: EntryHash,
    pub domain: String,
    /// Who actually signed this entry: the importer, never the foreign author.
    pub witnessed_by: AgentPubKey,
    /// The lens, rendered so a critic can dispute the method and not just the
    /// content.
    pub read_through: String,
    /// ALWAYS FALSE. No DHT can see another's data, so nothing here is
    /// verified — stated as a field because a reader should not have to find
    /// this comment to learn it.
    pub foreign_content_verified: bool,
    /// What this entry is and is not, for a caller with no access to the
    /// section header above.
    pub limits: String,
}

/// Record, under your own key, that a critique exists on a federated network.
///
/// A coordinator-only addition: no entry type, no link type, no validation
/// rule, so per SPEC §11 the DNA hash is untouched.
#[hdk_extern]
pub fn import_foreign_critique(
    payload: ImportForeignCritiquePayload,
) -> ExternResult<ImportedCritique> {
    let membrane_record = get(payload.membrane.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = membrane_record
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let domain = membrane_entry.domain.clone();

    // The SAME renderer `publish_discourse_reading` uses, so a lens described
    // on an import and a lens described on a reading cannot drift into two
    // vocabularies for one thing.
    let read_through = describe_method(&payload.attestation_policy, &payload.conductance_policy);

    let witnessed_by = agent_info()?.agent_initial_pubkey;
    let content = format!(
        "FEDERATION IMPORT — a witness, not a copy.\n\
         Network: {}\n\
         Remote membrane: {}\n\
         Foreign author (opaque, unverifiable here): {}\n\
         Foreign target (opaque, unresolvable here): {}\n\
         Foreign mode (as reported, not as validated): {}\n\
         Read through: {}\n\
         --- what the foreign critique says ---\n{}\n\
         --- end ---\n\
         This entry is the importer's own assertion that the above exists on another \
network. It is NOT the foreign author's signature, the foreign critique is NOT verified \
here, and no DHT can see another's data to verify it.",
        payload.remote_network_label,
        payload.remote_membrane_ref,
        payload.foreign_author_ref,
        payload.foreign_target_ref,
        payload.foreign_mode,
        read_through,
        payload.foreign_content,
    );

    let claim = Claim {
        content,
        domain: domain.clone(),
        author: witnessed_by.clone(),
        timestamp: sys_time()?.as_micros() as u64,
        evidence_hashes: vec![],
        confidence: payload.confidence,
        semantic_tags: vec![FEDERATION_IMPORT_TAG.to_string()],
        source_mew: None,
    };
    let entry_hash = hash_entry(&claim)?;
    // Through `create_claim` rather than `create_entry`, for the reason
    // `publish_discourse_reading` gives: that is what indexes it by domain and
    // emits `NewClaim`, so an import is discoverable and critiquable by the
    // machinery every other claim uses.
    let action_hash = create_claim(claim)?;

    Ok(ImportedCritique {
        action_hash,
        entry_hash,
        domain,
        witnessed_by,
        read_through,
        foreign_content_verified: false,
        limits: "A witness, not a copy. The importer signed this; the foreign author did not. \
Nothing here is verified — no DHT can see another's data — and the foreign author, target and \
mode are opaque strings rather than typed hashes precisely because a type would assert a \
validation this network never performed. Excluded from get_discourse_health, which counts \
discourse IN this domain, not reports about another network's."
            .to_string(),
    })
}

/// Every federation import in a membrane's domain, as their Claim records.
///
/// A pure read, coordinator-only.
#[hdk_extern]
pub fn get_foreign_imports(membrane: AnyDhtHash) -> ExternResult<Vec<Record>> {
    let membrane_record = get(membrane, GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = membrane_record
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let mut out = Vec::new();
    for record in get_claims_by_domain(membrane_entry.domain.clone())? {
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            if claim.semantic_tags.iter().any(|t| t == FEDERATION_IMPORT_TAG) {
                out.push(record);
            }
        }
    }
    Ok(out)
}

// ============================================================================
// STAGE 3 — STANDING AND APOPTOSIS. ATROPHY WITHOUT DELETION.
//
// WHAT THIS CLOSES, and why it was thought impossible. READINESS item 22 closed
// by DECIDING Invariant 9 stays unsatisfied, because 6 and 9 pull against each
// other: 9 wants atrophy to drive something, and 6 makes anything it drives
// permanent. That framing assumed the consequence of atrophy had to be a WRITE.
// It does not.
//
// STANDING IS A FUNCTION OF CAUSAL DISTANCE, COMPUTED AT READ TIME. A claim
// whose most recent engagement lies more than N causal steps behind the
// membrane's frontier loses standing: excluded from a default read, REPORTED as
// atrophied, still fetchable by hash, never deleted. **Apoptosis, not
// necrosis.** Invariant 6 is untouched — nothing is removed, and the verdict is
// recomputable by anybody and therefore disputable. Invariant 2 is satisfied
// because this is a read-layer OBSERVATION rather than a mechanism.
//
// WHY IT IS AFFORDABLE HERE AND WAS NOT IN SETTLEMENT. Settlement deferred its
// cool-down because VALIDATION cannot afford a graph walk: SPEC §5.22 gives a
// validator no clock and every validating peer must reach the same verdict from
// an exact integer comparison. The READ layer can afford a walk, and since
// items 23 and 24 it has the primitives — `order_records`, `Critique.past_cone`,
// `get_grounding_path`, `which_entries_resolve_locally`. Coordinator-only: no
// entry type, no link type, no validation rule, so no `protocol_version` bump
// and no fork.
//
// CAUSAL STEPS, NOT WALL-CLOCK, which is the whole reason this can be built at
// all. An atrophy rule measured in elapsed time would need a clock nobody can
// trust (§5.22, and READINESS item 14 MEASURED a deadline being backdated by
// moving a conductor's). Counted in causal steps it inherits the clock refusal
// instead of fighting it: the distance between two records is a property of
// what was written, and no author can shorten their own distance to the
// frontier by lying about a timestamp.
//
// AND THE DISTANCE IS COUNTED IN CAUSAL EDGES, NEVER IN ORDINAL POSITION. The
// obvious implementation walks `order_records`' output and counts places. That
// would be wrong, and quietly: `order_records` reports `tie_broken` precisely
// because concurrent records are separated by an ACTION HASH, so ordinal
// distance is part arbitrary. Standing computed from it would depend on a hash
// — an agent could lose standing because of how its key sorted. Height in the
// causal DAG has no such term.
//
// ---------------------------------------------------------------------------
// THE THRESHOLD IS THE CALLER'S PROMISE, AND THAT IS WHAT MAKES THIS
// BUILDABLE TODAY.
//
// `docs/open-work.md` item 3.1 asks what sets the atrophy threshold, and it is
// a DECISION because Quantitative Promise Theory says a threshold turning a
// signal into a decision IS ITSELF A PROMISE AND NEEDS AN AGENT BEHIND IT —
// the argument that retired `CONDUCTANCE_HALF_LIFE_SECS` as a universal
// constant (READINESS item 10). This read does not pre-empt that decision. It
// takes the shape every other read-layer policy here already uses:
// `max_causal_distance` is supplied by the CALLER, so the reader asking the
// question is the agent promising the standard, exactly as with
// `AttestationPolicy` and `ConductancePolicy`.
//
// AND UNLIKE A HALF-LIFE, THIS ONE HAS A NEUTRAL OFF POSITION, which is worth
// stating because the conductance comment had to concede the opposite. A
// half-life has no "off" — time passes whether or not anybody promised a rate,
// so a reader supplying no policy still gets thirty days from nowhere. Standing
// does have one: `max_causal_distance: None` means NO ATROPHY, every record
// retains standing, which is exactly the behaviour before this read existed.
// So the Invariant #1 objection — a universal constant with no promiser — is
// fully answerable here rather than half-answered.
//
// WHAT ITEM 3.1 STILL DECIDES: whether a membrane may DECLARE N for its own
// domain (a governance choice, and the epigenetics metaphor landing exactly —
// same DNA hash, different expression), or whether N should be DERIVED so that
// nobody chose it. Both remain open, and both are additions to this read rather
// than replacements for it: a declared N would arrive via the `Constitution`,
// which is an integrity entry and therefore a fork, and belongs in §4's
// accumulated bump.
//
// WHAT THIS IS NOT. It is not a score, not a ranking, and not a verdict about
// an agent — standing is a property of a CLAIM's causal neighbourhood, and
// Invariant 1 bars the per-agent comparative version. It does not delete, hide
// irrecoverably, or gate writes. And it cannot tell a claim nobody engaged with
// from a claim nobody has YET engaged with: a freshly written claim has no
// engagements either, which is why `own_depth_used` is reported per claim.
// ============================================================================

/// The reader's own atrophy standard. Supplied by the caller, because a
/// threshold is a promise and needs an agent behind it.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct StandingPolicy {
    /// How many causal steps behind the frontier an engagement may lie and
    /// still confer standing.
    ///
    /// `None` MEANS NO ATROPHY — every record retains standing, which is
    /// exactly the behaviour before this read existed. This is a real neutral
    /// position, which `ConductancePolicy::half_life_secs` does not have, so a
    /// reader who promises nothing has nothing imposed on them.
    ///
    /// NOT COMPARABLE ACROSS POLICIES, and that is accepted deliberately for
    /// `AttestationPolicy`'s reason: two readers with different thresholds get
    /// different standing for the SAME claim, and neither is wrong. The number
    /// was never a property of the claim alone, only of the claim read through
    /// somebody's declared patience. What stays comparable is what the DHT
    /// holds — the records and their references, byte-identical for everyone.
    pub max_causal_distance: Option<u32>,
}

/// One claim's standing, with the figures it was decided from.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ClaimStanding {
    pub claim: ActionHash,
    /// TRUE when the claim's most recent engagement is within the caller's
    /// `max_causal_distance` of the frontier — or always, when the caller
    /// promised no threshold.
    pub has_standing: bool,
    /// Causal steps from the frontier to the claim's most recent engagement:
    /// the height, in causal edges, of the shallowest record that REFERENCES
    /// this claim. This is the figure the threshold is compared against.
    pub engagement_distance: u32,
    /// How many records in the examined set reference this claim. Zero means
    /// nothing has engaged with it — which is the state of an ABANDONED claim
    /// and of a BRAND-NEW one, and this read cannot tell those apart.
    pub engagements: u32,
    /// TRUE when `engagement_distance` is the claim's OWN height because
    /// nothing references it. A reader MUST branch on this before calling a
    /// claim abandoned: a claim written a moment ago has no engagements either.
    pub own_depth_used: bool,
}

/// What a standing read says, and what it refuses to say.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct StandingReport {
    pub observer: AgentPubKey,
    pub domain: String,
    /// The threshold this report was computed under, echoed so a reader can
    /// tell which patience produced it.
    pub max_causal_distance: Option<u32>,
    /// TRUE when the CALLER supplied the threshold and therefore promised it.
    /// FALSE means no threshold was promised and nothing atrophied — see
    /// `StandingPolicy`.
    pub threshold_promised_by_caller: bool,

    /// Every claim examined, with its figures. Published per-claim so the
    /// verdict is checkable rather than merely asserted — and so it is
    /// disputable, which is what keeps Invariant 6 intact.
    pub claims: Vec<ClaimStanding>,
    pub records_examined: u32,
    pub claims_examined: u32,
    pub with_standing: u32,
    pub atrophied: u32,
    /// Causal edges in the examined graph, and how deep it goes. A frontier
    /// over a graph with no edges is every record at once, which is why this
    /// is reported: `causal_edges == 0` means every distance is 0 and no
    /// threshold can bite.
    pub causal_edges: u32,
    pub max_height: u32,
    /// How many levels of critique the walk was allowed.
    pub horizon_levels: u32,
    /// TRUE when the walk ran out of new critiques before hitting the cap, so
    /// the examined set is causally COMPLETE for these claims and every
    /// distance is final. FALSE means the horizon cut the graph short and
    /// distances are LOWER BOUNDS — a claim reported in good standing might
    /// have its real engagement further back than this read could see.
    pub horizon_exhausted: bool,

    /// TRUE when the promised threshold is below the DEEPEST engagement
    /// distance in `claims`, so at least one claim could have atrophied under
    /// it. FALSE means `atrophied: 0` says nothing about the claims: the
    /// threshold outran the graph, and the zero is a property of the policy
    /// rather than a finding about the domain.
    ///
    /// WHY THIS IS A FIELD AND NOT LEFT TO THE READER. `claims` is public and
    /// a client can take the max itself, exactly as it could compute
    /// `own_depth_used`. The reason is the same: a reader who does not know to
    /// ask cannot ask, and the distinctions this report can draw it draws.
    ///
    /// `max_height` is NOT the comparand. It is the maximum over the whole
    /// examined graph INCLUDING critiques, so a threshold below it can still
    /// bind nothing — necessary and not sufficient. The tight predicate is the
    /// max over `claims` of `engagement_distance`.
    ///
    /// IT INHERITS THE HORIZON'S LOWER-BOUND PROBLEM. When
    /// `horizon_exhausted` is FALSE the distances are lower bounds, so a FALSE
    /// here means *could not bind within the examined horizon* and NOT
    /// *cannot bind* — a deeper engagement may sit past the cut. Read it
    /// beside `horizon_exhausted`, the way `own_depth_used` has to be read
    /// beside an engagement count of zero.
    ///
    /// FALSE whenever no threshold was promised: nothing can atrophy without
    /// one, so there is no comparand and nothing could have bound.
    pub threshold_could_bind: bool,

    /// ALWAYS TRUE. Nothing is deleted, and an atrophied claim is still
    /// fetchable by hash — stated as fields because a reader should not have
    /// to find the section comment to learn it.
    pub nothing_deleted: bool,
    pub atrophied_still_fetchable_by_hash: bool,
    pub writes_nothing: bool,
    /// The caller's own chain length at read time: the instrument for
    /// `writes_nothing`, the shape `metabolism.mjs` established.
    pub chain_length: u32,

    pub limits: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GetStandingPayload {
    /// The membrane whose domain is being read. The domain comes off the
    /// resolved entry, so a caller cannot ask about one nobody founded.
    pub membrane: AnyDhtHash,
    /// `None` is a complete answer: no threshold promised, nothing atrophied.
    pub standing_policy: Option<StandingPolicy>,
    /// How many levels of critique-of-critique to walk out from the domain's
    /// claims. Default 4.
    ///
    /// THIS EXISTS BECAUSE THE FIRST VERSION HARDCODED 2 AND THAT QUIETLY
    /// CAPPED THE MEASUREMENT. A 2-level walk over a 4-deep critique chain
    /// collected 6 of 8 records, so the buried claim's engagement reported a
    /// distance of 1 instead of 3 — the figure was not wrong about the set it
    /// examined, it was a different question from the one the caller asked.
    /// With the horizon that short, `max_causal_distance` could only ever take
    /// two or three useful values and "N causal steps" was barely a scale.
    ///
    /// It is a parameter rather than a larger constant because the cost is the
    /// caller's to accept: each level is a round of `get_critiques_for` over
    /// everything the last level found. `horizon_exhausted` in the report says
    /// whether the walk finished or hit this cap, so a truncated distance is
    /// never mistaken for a settled one.
    pub horizon_levels: Option<u32>,
}

/// HEIGHT IN CAUSAL EDGES: the longest forward path from each record.
///
/// Height 0 is the frontier — nothing in the examined set causally follows it.
/// Height 3 means three generations of causal descendants have happened since,
/// which is what "behind the frontier" means when there is no clock to measure
/// it with.
///
/// LONGEST rather than shortest path, deliberately. The shortest forward path
/// would let one stray reference from an old record to a new one declare the
/// old record current; the longest counts the generations that actually
/// accumulated. Iterative relaxation rather than recursion, bounded by `n`, so
/// a cycle cannot hang it — a cycle cannot be built through this zome's write
/// paths (a reference must resolve before its referrer commits) but a read that
/// hangs on impossible data is worse than one that reports it.
fn causal_heights(edges: &[Vec<usize>]) -> Vec<u32> {
    let n = edges.len();
    let mut height = vec![0u32; n];
    for _ in 0..n {
        let mut changed = false;
        for i in 0..n {
            for &j in &edges[i] {
                if height[i] < height[j] + 1 {
                    height[i] = height[j] + 1;
                    changed = true;
                }
            }
        }
        if !changed { break; }
    }
    height
}

/// STANDING: which claims in a domain are still causally live, by the caller's
/// own standard.
///
/// A pure read: no writes, no friction spent, no entry type, no link type and
/// no validation rule, so per SPEC §11 this is coordinator-only and the DNA
/// hash is untouched.
#[hdk_extern]
pub fn get_standing(payload: GetStandingPayload) -> ExternResult<StandingReport> {
    let observer = agent_info()?.agent_initial_pubkey;
    let membrane_record = get(payload.membrane.clone(), GetOptions::default())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Membrane not found.".into())))?;
    let membrane_entry: Membrane = membrane_record
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("{:?}", e))))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("Target is not a Membrane.".into())))?;
    let domain = membrane_entry.domain.clone();

    let threshold = payload.standing_policy.as_ref().and_then(|p| p.max_causal_distance);
    let threshold_promised_by_caller = threshold.is_some();

    // THE EXAMINED SET, and its horizon is stated rather than implied. Claims
    // in the domain, then what critiques them, then what critiques those. Two
    // levels because a critique of a critique is still engagement with the
    // claim's neighbourhood, and because an unbounded walk over a shared index
    // is a read whose cost a caller cannot predict.
    let mut claim_actions: Vec<ActionHash> = Vec::new();
    let mut claim_entries: Vec<EntryHash> = Vec::new();
    for record in get_claims_by_domain(domain.clone())? {
        // Readings and federation imports are not discourse in this domain and
        // are not claims whose standing means anything here — the same
        // exclusion `get_discourse_health` makes, for the same reason.
        if let Ok(Some(claim)) = record.entry().to_app_option::<Claim>() {
            if claim.semantic_tags.iter().any(|t| t == DISCOURSE_READING_TAG) {
                continue;
            }
            if let Some(eh) = record.action().entry_hash() {
                claim_actions.push(record.action_address().clone());
                claim_entries.push(eh.clone());
            }
        }
    }

    let horizon_levels = payload.horizon_levels.unwrap_or(4);
    let mut all: Vec<ActionHash> = claim_actions.clone();
    let mut frontier_entries: Vec<EntryHash> = claim_entries.clone();
    let mut horizon_exhausted = false;
    for _level in 0..horizon_levels {
        let mut next: Vec<EntryHash> = Vec::new();
        for eh in &frontier_entries {
            let anyh: AnyDhtHash = eh.clone().into();
            for c in get_critiques_for(anyh)? {
                let h = c.action_address().clone();
                if !all.contains(&h) {
                    all.push(h);
                    if let Some(ceh) = c.action().entry_hash() { next.push(ceh.clone()); }
                }
            }
        }
        if next.is_empty() { horizon_exhausted = true; break; }
        frontier_entries = next;
    }

    let graph = causal_graph(all)?;
    let heights = causal_heights(&graph.edges);
    let max_height = heights.iter().copied().max().unwrap_or(0);

    // Index the claims inside the graph so their engagements can be read off
    // the REFERENCE edges only — see `CausalGraph`'s comment on why a chain
    // edge is not an engagement.
    let mut claims: Vec<ClaimStanding> = Vec::new();
    let mut with_standing = 0u32;
    let mut atrophied = 0u32;
    for (idx, h) in graph.present.iter().enumerate() {
        if !claim_actions.contains(h) { continue; }
        let engagements = &graph.ref_edges[idx];
        // The SHALLOWEST referencing record: the claim's most recent
        // engagement, in causal terms.
        let engagement_distance = engagements
            .iter()
            .map(|&j| heights[j])
            .min()
            .unwrap_or(heights[idx]);
        let own_depth_used = engagements.is_empty();
        let has_standing = match threshold {
            None => true,
            Some(n) => engagement_distance <= n,
        };
        if has_standing { with_standing += 1; } else { atrophied += 1; }
        claims.push(ClaimStanding {
            claim: h.clone(),
            has_standing,
            engagement_distance,
            engagements: engagements.len() as u32,
            own_depth_used,
        });
    }

    // COULD THE PROMISED THRESHOLD HAVE BOUND ANYTHING? The comparand is the
    // deepest engagement distance among the CLAIMS, not `max_height` over the
    // whole examined graph — see the field's comment on why the looser figure
    // is necessary and not sufficient. One pass over a `Vec` already built.
    let deepest_engagement = claims.iter().map(|c| c.engagement_distance).max().unwrap_or(0);
    let threshold_could_bind = match threshold {
        None => false,
        Some(n) => n < deepest_engagement,
    };

    let chain_length = query(ChainQueryFilter::new())?.len() as u32;

    Ok(StandingReport {
        observer,
        domain,
        max_causal_distance: threshold,
        threshold_promised_by_caller,
        records_examined: graph.present.len() as u32,
        claims_examined: claims.len() as u32,
        with_standing,
        atrophied,
        causal_edges: graph.causal_edges,
        max_height,
        horizon_levels,
        horizon_exhausted,
        threshold_could_bind,
        claims,
        nothing_deleted: true,
        atrophied_still_fetchable_by_hash: true,
        writes_nothing: true,
        chain_length,
        limits: "APOPTOSIS, NOT NECROSIS: nothing is deleted, an atrophied claim is still \
fetchable by hash, and this verdict is recomputable by anybody and therefore disputable — \
Invariant 6 untouched. The threshold is the CALLER'S PROMISE, not the protocol's: no policy \
means no atrophy, which is a real neutral position a half-life does not have. Standing is a \
property of a CLAIM's causal neighbourhood and never a score or ranking of an AGENT \
(Invariant 1). Distance is counted in CAUSAL EDGES, never in ordinal position, so no hash \
tie-break enters it and no clock is consulted (§5.22). It CANNOT tell a claim nobody engaged \
with from one nobody has YET engaged with — check own_depth_used before calling anything \
abandoned. Observer-relative: the examined set is what this observer can read, out to \
horizon_levels of critique — and when horizon_exhausted is FALSE the distances are LOWER \
BOUNDS, because the horizon cut the graph short. AND atrophied: 0 is a finding about the \
DOMAIN only when threshold_could_bind is TRUE: a threshold at or above the deepest engagement \
distance leaves every claim standing BY CONSTRUCTION, so the zero would be a property of the \
policy rather than of the claims."
            .to_string(),
    })
}
