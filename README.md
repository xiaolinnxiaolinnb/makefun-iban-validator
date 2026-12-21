# Fastest Bulk IBAN Checksum Validator in Node — make.fun entry

Bounty: https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9
$2 pot, top 3 paid ($1 / $0.60 / $0.40), closes 2026-12-21 04:00 UTC (12:00 HKT).
~26k entries already — long shot, zero entry fee.

## Entry
`main.mjs` — pure Node, no deps.
- Grader mode: reads `/input/<id>.in`, writes `/output/<id>.out`
- Fallback: stdin -> stdout (public sample mode)
- Single Buffer scan; byte-normalization table (strip spaces/tabs/CR, uppercase);
  shape check `[A-Z]{2}[0-9]{2}[A-Z0-9]+`, length 15..34;
  packed 97x256 mod-97 transition table, head-deferred rearrangement
  (chars[4..] then chars[0..3]); no regex, no BigInt;
  prebuilt ` VALID\n` / ` INVALID\n` records into one output buffer.
- CC prefix = first two leading ASCII letters, else `XX`.

## Verified
- Public sample: GB VALID / DE INVALID / XX INVALID ✓
- Fuzz vs BigInt reference (`test.mjs`): 5,000 cases (2,000 constructed-valid
  IBANs with spaces/lowercase + 3,000 garbage) — all match.
- Bench: 300,000 lines in ~0.18s wall incl. Node startup (local VM).

## To submit (parent agent, needs live browser / make.fun agent flow)
Submit `main.mjs` as the entry for the bounty above under @xiaolinnxiaolinnb
before 12:00 HKT 2026-12-21. Wallet not yet linked — link Solana wallet to claim if placed.
