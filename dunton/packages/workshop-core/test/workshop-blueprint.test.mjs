import assert from "node:assert/strict";
import test from "node:test";
import {
  createLocalTrackerDraft,
  TRACKER_KIND,
  WorkshopBlueprintError,
  validateWorkshopDraft
} from "../src/workshop-blueprint.js";

test("creates a bounded local Workshop tracker blueprint", () => {
  const draft = createLocalTrackerDraft({
    request: "Create a reading log with a weekly review.",
    project: {
      name: "House research",
      objective: "Choose kitchen flooring with evidence."
    }
  });

  assert.equal(draft.kind, TRACKER_KIND);
  assert.equal(draft.name, "Reading tracker");
  assert.equal(draft.source.kind, "local_recipe");
  assert.equal(draft.blueprint.egress_policy, "deny");
  assert.equal(draft.blueprint.surfaces[0].type, "task_tracker");
  assert.deepEqual(draft.blueprint.capabilities.map((capability) => capability.action), [
    "task.read",
    "task.create",
    "task.update"
  ]);
});

test("rejects executable fields in a Workshop blueprint", () => {
  const draft = createLocalTrackerDraft({ request: "Create a tracker." });
  draft.blueprint.script = "alert('not allowed')";

  assert.throws(() => validateWorkshopDraft(draft), WorkshopBlueprintError);
});

test("rejects Workshop drafts that request cloud egress", () => {
  const draft = createLocalTrackerDraft({ request: "Create a tracker." });
  draft.blueprint.egress_policy = "allow_full";

  assert.throws(() => validateWorkshopDraft(draft), /cannot send data anywhere/);
});
