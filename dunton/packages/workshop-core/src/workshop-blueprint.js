/**
 * The Workshop's first safe compilation target.
 *
 * A future Workshop Author Run may produce the same shape, but this module is
 * intentionally independent from any model or browser surface. It accepts
 * only a small native capability catalog and never carries executable code,
 * remote endpoints, credentials, or browser authority.
 */

export const WORKSHOP_NAMESPACE = "x-dunton.workshop";
export const WORKSHOP_SCHEMA_VERSION = 1;
export const TRACKER_KIND = "project_tracker";

export const TRACKER_CAPABILITIES = Object.freeze([
  Object.freeze({
    action: "task.read",
    effect: "allow",
    label: "Read tasks in this Project"
  }),
  Object.freeze({
    action: "task.create",
    effect: "allow",
    label: "Add tasks in this Project"
  }),
  Object.freeze({
    action: "task.update",
    effect: "allow",
    label: "Update tasks created by this tracker"
  })
]);

const MAX_REQUEST_LENGTH = 2_000;
const ALLOWED_DRAFT_KEYS = new Set(["kind", "name", "request", "source", "blueprint"]);
const ALLOWED_BLUEPRINT_KEYS = new Set([
  "schema_version",
  "kind",
  "surfaces",
  "data",
  "actions",
  "agent_instructions",
  "capabilities",
  "egress_policy",
  "automation"
]);

export class WorkshopBlueprintError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "WorkshopBlueprintError";
    this.code = code;
  }
}

/**
 * A deterministic author for the initial local-only recipe. Calling this an
 * author (rather than an agent) is deliberate: no model is invoked until the
 * Agent Gateway and capability broker exist.
 */
export function createLocalTrackerDraft({ request, project = {} }) {
  const normalizedRequest = boundedText(request, "Workshop request", MAX_REQUEST_LENGTH);
  const name = trackerNameFor(normalizedRequest);
  const projectName = boundedTextOr(project.name, "this Project", 512);
  const objective = boundedTextOr(project.objective, "the Project objective", 2_000);

  const draft = {
    kind: TRACKER_KIND,
    name,
    request: normalizedRequest,
    source: {
      kind: "local_recipe",
      label: "Local tracker recipe"
    },
    blueprint: {
      schema_version: WORKSHOP_SCHEMA_VERSION,
      kind: TRACKER_KIND,
      surfaces: [{
        id: "project_tracker",
        type: "task_tracker",
        placement: "project_side_panel",
        title: name
      }],
      data: {
        entity: "task",
        fields: [
          { id: "title", type: "text", label: "Task" },
          { id: "status", type: "status", label: "Status" }
        ]
      },
      actions: [
        { id: "create_task", type: "task.create", label: "Add task" },
        { id: "update_task_status", type: "task.update", label: "Update status" }
      ],
      agent_instructions: `Use ${name} only for tasks in ${projectName}. Keep every item tied to the Project objective: ${objective}. Create or update a task only through Dunton's approved task capability.`,
      capabilities: TRACKER_CAPABILITIES.map((capability) => ({ ...capability })),
      egress_policy: "deny",
      automation: {
        state: "not_configured",
        summary: "No schedule, external connection, or browser action is enabled."
      }
    }
  };

  return validateWorkshopDraft(draft);
}

/**
 * Strict validation is repeated at the privileged boundary so a future Author
 * Run, a stale UI, or an imported draft cannot smuggle code through as data.
 */
export function validateWorkshopDraft(value) {
  assertPlainObject(value, "Workshop draft must be an object.");
  assertOnlyKeys(value, ALLOWED_DRAFT_KEYS, "Workshop draft");

  const kind = exactText(value.kind, "Workshop kind", 128);
  if (kind !== TRACKER_KIND) {
    throw new WorkshopBlueprintError("unsupported_workshop_kind", "This Workshop recipe is not supported.");
  }

  const name = exactText(value.name, "Workshop name", 160);
  const request = exactText(value.request, "Workshop request", MAX_REQUEST_LENGTH);
  assertPlainObject(value.source, "Workshop source must be an object.");
  const sourceKind = exactText(value.source.kind, "Workshop source kind", 64);
  const sourceLabel = exactText(value.source.label, "Workshop source label", 160);
  if (sourceKind !== "local_recipe") {
    throw new WorkshopBlueprintError("unsupported_workshop_author", "This Workshop author is not supported yet.");
  }

  const blueprint = validateBlueprint(value.blueprint, name);
  return {
    kind,
    name,
    request,
    source: { kind: sourceKind, label: sourceLabel },
    blueprint
  };
}

function validateBlueprint(value, name) {
  assertPlainObject(value, "Workshop blueprint must be an object.");
  assertOnlyKeys(value, ALLOWED_BLUEPRINT_KEYS, "Workshop blueprint");
  if (value.schema_version !== WORKSHOP_SCHEMA_VERSION || value.kind !== TRACKER_KIND) {
    throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop blueprint version is not supported.");
  }

  if (!Array.isArray(value.surfaces) || value.surfaces.length !== 1) {
    throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop blueprint needs one native surface.");
  }
  const surface = value.surfaces[0];
  assertPlainObject(surface, "Workshop surface must be an object.");
  if (surface.id !== "project_tracker" || surface.type !== "task_tracker" || surface.placement !== "project_side_panel") {
    throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop surface is not supported.");
  }
  if (exactText(surface.title, "Workshop surface title", 160) !== name) {
    throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop surface title must match the Workshop name.");
  }

  assertPlainObject(value.data, "Workshop data definition must be an object.");
  if (value.data.entity !== "task" || !Array.isArray(value.data.fields) || value.data.fields.length !== 2) {
    throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop data definition is not supported.");
  }
  assertFields(value.data.fields);

  if (!Array.isArray(value.actions) || value.actions.length !== 2) {
    throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop actions are not supported.");
  }
  assertActions(value.actions);

  const agentInstructions = exactText(value.agent_instructions, "Workshop agent instructions", 4_000);
  if (value.egress_policy !== "deny") {
    throw new WorkshopBlueprintError("invalid_workshop_egress", "The first Workshop recipe cannot send data anywhere.");
  }
  assertCapabilities(value.capabilities);
  assertPlainObject(value.automation, "Workshop automation must be an object.");
  if (value.automation.state !== "not_configured") {
    throw new WorkshopBlueprintError("invalid_workshop_automation", "The first Workshop recipe cannot schedule work.");
  }

  return {
    schema_version: WORKSHOP_SCHEMA_VERSION,
    kind: TRACKER_KIND,
    surfaces: [{
      id: "project_tracker",
      type: "task_tracker",
      placement: "project_side_panel",
      title: name
    }],
    data: {
      entity: "task",
      fields: value.data.fields.map((field) => ({ ...field }))
    },
    actions: value.actions.map((action) => ({ ...action })),
    agent_instructions: agentInstructions,
    capabilities: TRACKER_CAPABILITIES.map((capability) => ({ ...capability })),
    egress_policy: "deny",
    automation: {
      state: "not_configured",
      summary: exactText(value.automation.summary, "Workshop automation summary", 512)
    }
  };
}

function assertFields(fields) {
  const expected = [
    { id: "title", type: "text", label: "Task" },
    { id: "status", type: "status", label: "Status" }
  ];
  for (let index = 0; index < expected.length; index += 1) {
    const field = fields[index];
    assertPlainObject(field, "Workshop field must be an object.");
    if (field.id !== expected[index].id || field.type !== expected[index].type || field.label !== expected[index].label) {
      throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop fields are not supported.");
    }
  }
}

function assertActions(actions) {
  const expected = [
    { id: "create_task", type: "task.create", label: "Add task" },
    { id: "update_task_status", type: "task.update", label: "Update status" }
  ];
  for (let index = 0; index < expected.length; index += 1) {
    const action = actions[index];
    assertPlainObject(action, "Workshop action must be an object.");
    if (action.id !== expected[index].id || action.type !== expected[index].type || action.label !== expected[index].label) {
      throw new WorkshopBlueprintError("invalid_workshop_blueprint", "Workshop actions are not supported.");
    }
  }
}

function assertCapabilities(value) {
  if (!Array.isArray(value) || value.length !== TRACKER_CAPABILITIES.length) {
    throw new WorkshopBlueprintError("invalid_workshop_capabilities", "Workshop capabilities are not supported.");
  }
  for (let index = 0; index < TRACKER_CAPABILITIES.length; index += 1) {
    const capability = value[index];
    const expected = TRACKER_CAPABILITIES[index];
    assertPlainObject(capability, "Workshop capability must be an object.");
    if (capability.action !== expected.action || capability.effect !== expected.effect || capability.label !== expected.label) {
      throw new WorkshopBlueprintError("invalid_workshop_capabilities", "Workshop capabilities are not supported.");
    }
  }
}

function trackerNameFor(request) {
  const normalized = request.toLowerCase();
  if (/\b(read(?:ing)?|books?|articles?)\b/.test(normalized)) return "Reading tracker";
  if (/\b(research|source|compare)\b/.test(normalized)) return "Research tracker";
  if (/\b(home|house|renovation)\b/.test(normalized)) return "Home project tracker";
  return "Project tracker";
}

function boundedText(value, label, maximum) {
  if (typeof value !== "string") {
    throw new WorkshopBlueprintError("invalid_workshop_draft", `${label} must be text.`);
  }
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized || normalized.length > maximum) {
    throw new WorkshopBlueprintError("invalid_workshop_draft", `${label} must be between 1 and ${maximum} characters.`);
  }
  return normalized;
}

function boundedTextOr(value, fallback, maximum) {
  if (typeof value !== "string") return fallback;
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized && normalized.length <= maximum ? normalized : fallback;
}

function exactText(value, label, maximum) {
  return boundedText(value, label, maximum);
}

function assertPlainObject(value, message) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new WorkshopBlueprintError("invalid_workshop_draft", message);
  }
}

function assertOnlyKeys(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      throw new WorkshopBlueprintError("invalid_workshop_blueprint", `${label} contains an unsupported field.`);
    }
  }
}
