# 3. Project manifest

`.dunton/project.json` identifies the Project and its current high-level state.

## 3.1 Required fields

- `schema_version`
- `project_id`
- `name`
- `mode`
- `lifecycle`
- `objective`
- `created_at`
- `updated_at`

## 3.2 Modes

- `area` — ongoing responsibility without a finite completion point.
- `project` — goal-oriented work with a meaningful definition of done.
- `scratch` — temporary investigation or comparison.

## 3.3 Lifecycle

```text
inbox | active | waiting | review | done | archived
```

Lifecycle is independent from mode. An Area can be active or archived; a Scratch Project can be promoted by changing mode.

## 3.4 Example

```json
{
  "schema_version": "0.1",
  "project_id": "018f2f6a-4a7a-7b2a-8c3d-4e5f6a7b8c9d",
  "name": "Dunton Browser",
  "slug": "dunton-browser",
  "mode": "project",
  "lifecycle": "active",
  "objective": "Ship a private Chromium browser alpha and a production Chrome extension.",
  "definition_of_done": [
    "Projects persist independently from tabs",
    "A local root can be attached and exported portably",
    "One isolated agent Run can be reviewed and merged"
  ],
  "constitution_path": "DUNTON.md",
  "sensitivity": "confidential",
  "default_egress_policy": "ask",
  "created_at": "2026-08-12T18:00:00+03:00",
  "updated_at": "2026-08-12T18:00:00+03:00",
  "revision": "sha256:...",
  "extensions": {}
}
```

## 3.5 Constitution

`constitution_path` SHOULD point to a human-readable Markdown file. The constitution can include:

- objective and definition of done;
- current status;
- constraints;
- terminology;
- research standards;
- preferred outputs;
- allowed and forbidden actions;
- model/provider preferences;
- links to relevant Skills.

Provider-specific instruction files MAY project or reference the constitution but MUST NOT silently become more canonical than it.

## 3.6 Sensitivity and egress

Project sensitivity provides a default classification. Individual Resources and roots may be stricter.

Core egress policies:

- `deny`
- `ask`
- `allow_excerpt`
- `allow_full`

The most restrictive applicable policy wins unless the user grants a narrower explicit exception.
