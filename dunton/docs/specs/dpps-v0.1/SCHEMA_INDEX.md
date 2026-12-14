# Schema index

| Schema | File type |
|---|---|
| Common definitions | `schemas/common.schema.json` |
| Project manifest | `schemas/project.schema.json` |
| Root declarations | `schemas/roots.schema.json` |
| Resource record | `schemas/resource.schema.json` |
| Relationship record | `schemas/relationship.schema.json` |
| Memory record | `schemas/memory.schema.json` |
| Decision record | `schemas/decision.schema.json` |
| Task record | `schemas/task.schema.json` |
| Event record | `schemas/event.schema.json` |
| Run manifest | `schemas/run.schema.json` |
| Run action | `schemas/action.schema.json` |
| Proposed Run changes | `schemas/changes.schema.json` |
| Binding collection | `schemas/binding.schema.json` |
| Device/window View | `schemas/view.schema.json` |
| Automation collection | `schemas/automation.schema.json` |
| Export manifest | `schemas/export-manifest.schema.json` |

Projection, projection-receipt, and domain/workspace interchange schemas are
deliberately absent from v0.1. They require a versioned format evolution rather
than provider fields hidden in generic Binding metadata.
