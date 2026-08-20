# ADR-0009: Use Dunton and the DPPS namespace

- **Status:** Accepted
- **Date:** 2026-08-13

## Context

The product needs one durable identity across its browser surfaces, local
companion, portable Project format, URI schemes, JSON Schema identifiers, and
user-facing documentation. Leaving a retired working identity in the portable
format would create avoidable ambiguity and leak a name the product no longer
uses.

The format is still a pre-release draft. No implementation compatibility has
been promised, so a clean namespace migration is lower risk than carrying a
legacy protocol solely for backward compatibility.

## Decision

Use **Dunton** as the product's working public brand and `dunton.ai` as its
primary domain. Rename the portable format to the **Dunton Portable Project
Specification (DPPS)**.

DPPS v0.1 uses:

- `DUNTON.md` for canonical human-readable Project guidance;
- `.dunton/` for portable Project records;
- `.duntonproject` for archive packages;
- `dunton-*://` URI schemes;
- `urn:dunton:dpps:*` JSON Schema identifiers; and
- `x-dunton-*` extension namespaces.

The native-messaging spike uses the Dunton companion name and
`com.arki.dunton_spike` host identifier.

## Consequences

### Positive

- One coherent product and protocol identity.
- Package, command, host, and documentation names match the public brand.
- The early draft avoids accumulating permanent compatibility debt.

### Negative

- Pre-migration draft packages need an explicit migration before DPPS tooling
  can validate or package them.
- Native-messaging registrations must be reinstalled when the host identifier
  or on-disk path changes.
- Trademark clearance remains a pre-launch and pre-filing gate; this decision
  does not constitute legal clearance.

## Revisit when

A public DPPS release makes backward compatibility material, or trademark
counsel requires a change to the selected brand.
