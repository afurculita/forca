import {
  assertRuntimeRequest,
  createErrorResponse,
  createSuccessResponse,
  ProtocolError,
  PROTOCOL_VERSION
} from "../../protocol/src/runtime-protocol.js";
import { createLocalTrackerDraft } from "../../workshop-core/src/workshop-blueprint.js";

/**
 * Privileged application service. Surfaces communicate only through the
 * protocol; this service is the eventual home for policy and agent gateways.
 */
export class RuntimeService {
  constructor({ projectStore, workshopAuthor = localWorkshopAuthor }) {
    this.projectStore = projectStore;
    this.workshopAuthor = workshopAuthor;
  }

  async handle(rawRequest) {
    let request;
    try {
      request = assertRuntimeRequest(rawRequest);
      const data = await this.dispatch(request);
      return createSuccessResponse(request.requestId, data);
    } catch (error) {
      return createErrorResponse(rawRequest?.requestId, normalizeError(error));
    }
  }

  async dispatch(request) {
    const { type, payload } = request;
    switch (type) {
      case "health.check": {
        const projects = await this.projectStore.listProjects();
        return {
          status: "ready",
          protocolVersion: PROTOCOL_VERSION,
          storage: "local_portable_projects",
          projectCount: projects.length
        };
      }
      case "projects.list":
        return { projects: await this.projectStore.listProjects() };
      case "projects.create":
        return { project: await this.projectStore.createProject(payload) };
      case "projects.get":
        return { project: await this.projectStore.getProject(payload.projectId) };
      case "views.get_binding":
        return { binding: await this.projectStore.getWindowBinding(payload.windowRef) };
      case "views.bind_project":
        return { binding: await this.projectStore.bindWindow(payload) };
      case "views.reset_bindings":
        await this.projectStore.resetWindowBindings();
        return { reset: true };
      case "resources.capture":
        return await this.projectStore.captureResources(payload);
      case "projects.restore_working_set":
        return { resources: await this.projectStore.restoreWorkingSet(payload.projectId) };
      case "workshop.drafts.create": {
        const project = await this.projectStore.getProject(payload.projectId);
        const draft = await this.workshopAuthor.createDraft({ project, request: payload.request });
        return { draft: await this.projectStore.saveWorkshopDraft({ projectId: payload.projectId, draft }) };
      }
      case "workshop.list":
        return await this.projectStore.listWorkshop(payload.projectId);
      case "workshop.modules.install":
        return { module: await this.projectStore.installWorkshopModule(payload) };
      case "workshop.modules.set_state":
        return { module: await this.projectStore.setWorkshopModuleState(payload) };
      case "workshop.tasks.list":
        return { tasks: await this.projectStore.listWorkshopTasks(payload.projectId) };
      case "workshop.tasks.create":
        return { task: await this.projectStore.createWorkshopTask(payload) };
      case "workshop.tasks.set_status":
        return { task: await this.projectStore.setWorkshopTaskStatus(payload) };
      default:
        throw new ProtocolError("unknown_request", "This Runtime request is not supported.");
    }
  }
}

const localWorkshopAuthor = {
  createDraft({ request, project }) {
    return createLocalTrackerDraft({ request, project });
  }
};

function normalizeError(error) {
  if (error instanceof ProtocolError) return error;
  if (typeof error?.code === "string" && typeof error?.message === "string") return error;
  return {
    code: "runtime_error",
    message: "The Dunton Runtime could not complete that request."
  };
}
