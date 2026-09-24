import {
  assertRuntimeRequest,
  createErrorResponse,
  createSuccessResponse,
  ProtocolError,
  PROTOCOL_VERSION
} from "../../protocol/src/runtime-protocol.js";
import { createLocalTrackerDraft } from "../../workshop-core/src/workshop-blueprint.js";
import { ConnectionRegistry } from "./connections.js";
import { ProviderRegistry } from "./model-providers.js";
import { ThreadService } from "./thread-service.js";

/**
 * Privileged application service. Surfaces communicate only through the
 * protocol; this service is the eventual home for policy and agent gateways.
 */
export class RuntimeService {
  constructor({ projectStore, workshopAuthor = localWorkshopAuthor, providers, connections, clock }) {
    this.projectStore = projectStore;
    this.workshopAuthor = workshopAuthor;
    this.threads = new ThreadService({
      projectStore,
      providers: providers ?? new ProviderRegistry({ dataDirectory: projectStore.dataDirectory }),
      connections: connections ?? new ConnectionRegistry({ dataDirectory: projectStore.dataDirectory }),
      clock
    });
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
        return await this.projectStore.bindWindow(payload);
      case "views.reset_bindings":
        return await this.projectStore.resetWindowBindings();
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
      case "providers.list":
        return { providers: await this.threads.listProviders() };
      case "threads.list":
        return { threads: await this.threads.listThreads(payload.projectId) };
      case "threads.create":
        return { thread: await this.threads.createThread(payload) };
      case "threads.get":
        return await this.threads.getThread(payload);
      case "threads.send":
        return await this.threads.send(payload);
      case "threads.ask_provisional":
        return await this.threads.askProvisional(payload);
      case "threads.promote":
        return await this.threads.promote(payload);
      case "consents.list":
        return { consents: await this.threads.listConsents(payload.projectId) };
      case "consents.revoke":
        return await this.threads.revokeConsent(payload);
      case "knowledge.list":
        return { knowledge: await this.threads.listKnowledge(payload.projectId) };
      case "knowledge.propose":
        return { change: await this.threads.proposeMemory(payload) };
      case "knowledge.commit":
        return await this.threads.commitMemory(payload);
      case "knowledge.discard":
        return await this.threads.discardMemory(payload);
      case "connections.list":
        return { connections: await this.threads.listConnections(payload.projectId) };
      case "connections.bind":
        return await this.threads.bindConnection(payload);
      case "connections.unbind":
        return await this.threads.unbindConnection(payload);
      case "connections.run":
        return await this.threads.runTool(payload);
      case "connections.decline":
        return await this.threads.declineTool(payload);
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
