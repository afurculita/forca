# Browser Shape — open questions

1. **Does a Project's "AI off" travel with the Project?** If a Project is
   exported or shared, should the copy keep AI off? Recommendation: yes. The
   setting is a statement about the material, not the person. This changes
   the portable format, so it needs a DPPS schema and changelog update.
2. **Is a local search or embedding model "AI"?** The
   [knowledge-aware command box](../../sitemap/browser/07-knowledge-aware-command-box.md)
   and [knowledge domains](../knowledge-domains/README.md) may use one.
   Recommendation: yes. Anything that runs a model gets a switch, because
   people who want no AI will not accept a hidden one.
3. **What do kits mean in Dunton for Chrome?** AI switches apply there too,
   since the Runtime enforces them. For space items, a candidate is: the side
   panel never opens by itself, the HUD opens only when summoned, and the
   extension has no learned slots.
4. **Organization-managed Profiles.** Can an organization lock a Profile's
   switches off? Not in v1.
5. **Does making a Project capture the open tabs?** The leaning: the Project
   holds the space's tabs as re-entry state only, and nothing from those pages
   enters Knowledge until the person keeps it. The step says so in one line.
   Unresolved: the 2026-10-31 ruling makes the Project "in place", but a
   Context's Project link is immutable (`ADR-0012:84`). Either amend ADR-0012
   for the one change "no Project → new Project", or open a new context and
   reopen the tabs (`.work/shape-presets/remember-synthesis.md` §2d).
6. **RFC-0018's Activity detection default.** `RFC-0018:158-162` starts a new
   Profile with Activity detection on when AI is enabled. That clashes with
   "turning a Project on starts no watching". The RFC is still Proposed.
   Either the RFC defaults it off, or the Answers choice must say it turns
   Activity detection on.
7. **DUNTON.md principle 5, "Re-entry is the north star".** The founder
   disagrees: Knowledge is the heart of a Project, and re-entry is a benefit
   shown under it. The principle needs new wording from the founder.
8. **Sub-spaces are not in the object model yet.** "A sub-space can follow its
   parent" is decided, but ADR-0004, ADR-0012 and the glossary have no
   sub-space. Open: is it a space with a parent link, does it share the
   parent's Project, and can it cross Profiles? A sub-space is not a private
   memory compartment: spaces in one Project share its Knowledge.
9. **Built-in kit contents.** Resolved 2026-11-04: kits set only what a space
   keeps and its security; Reading view, Glance and Splits left the kits; Banking
   turns answers off. Still open: the suggested Skills each kit names.
10. **Names that still say "tools" or "Steward".** The learned-pins switch was
    labelled "Pin tools I use often", and the Agent Runs group has a Steward
    row. "Tools" is no longer an on-screen word, and the Steward stays hidden.
    Both rows need new on-screen labels.

## Settled

- **Memory vs Knowledge.** Settled as **Knowledge** (founder, 2026-11-04).
  Knowledge is the part and page name. "Memory" names one reviewed record,
  and "remembers" may appear in sentences ("What this Project remembers").
