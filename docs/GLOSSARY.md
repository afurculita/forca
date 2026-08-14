# Glossary

## Area

An ongoing Project mode without a finite definition of done, such as Work, Personal, or Health.

## Artifact

A managed output produced by a person or Run, with media type, revision, sources, and provenance.

## Attention Inbox

Project-oriented list of results, decisions, failures, changes, and external actions that genuinely require user attention.

## Binding

Portable reference connecting a Dunton Project to an external Project, conversation, repository, identity, service object, MCP server, sync peer, or executor.

## Browser diff

Review surface showing Resources, files, memory, tasks, decisions, View state, and external actions proposed by a Run.

## Browser Context

Concrete, host-local browsing container. A persistent human Browser Context is
Profile-backed; an agent Browser Context is disposable or restricted by default.
It may be associated with a Project but never becomes portable Project state.

## Browser Runner

Separate browser process or context used for isolated agent browsing, especially when Dunton is running as a Chrome extension.

## Constitution

Human-readable canonical Project guidance, normally `DUNTON.md`: objective, definition of done, constraints, terminology, and policy.

## Egress

Project data leaving the local device or trusted environment for a provider, remote executor, or connected service.

## DPPS

Dunton Portable Project Specification: the provider-neutral folder/package representation of durable Project state.

## Live Resource

A Resource associated with changing external state and optional monitoring, such as a pull request, document, email thread, price page, or CI build.

## Profile

Identity and security boundary containing cookies, logins, autofill, extensions, certificates, and organizational policy.

## Profile Binding

Device-local, opaque policy association from a Project or origin rule to a
Profile. It informs routing but does not contain or export cookies, sessions,
credentials, or a Profile directory.

## Project

Durable work boundary containing purpose, Resources, files, decisions, memory, tasks, artifacts, automations, and Runs.

## Project graph

Resources and Project entities connected by typed relationships and provenance.

## Project Runtime

The system that stores Project state, observes events, applies rules, coordinates the Steward, and starts Runs.

## Re-entry Brief

Compact summary shown after interruption: objective, last state, changes, blockers, completed Runs, decisions, and best next action.

## Resource

Durable item in a Project: webpage, file, repository, external object, conversation, note, dataset, or artifact.

## Root

Portable alias for a local folder or repository attached to a Project, with independent capabilities and egress policy.

## Run

Bounded execution branch with objective, selected context, capabilities, isolation, runtime, events, output, and reviewable changes.

## Scratch

Temporary Project mode for short comparisons or investigations; may be promoted or archived automatically.

## Skill

Portable reusable procedure with applicability, inputs, tools, steps, permissions, output schema, validation, and optional scripts/references.

## Smart Routing

Deterministic and semantic system that directs new resources to the appropriate Project, state, Profile, or Peek.

## Steward

Resident Project agent responsible for continuity, organization, monitoring, attention, and coordination of Worker Runs.

## View

Device/window-specific spatial representation of a Project: open tabs, selection, splits, sidebar, and geometry.

## Worker

Agent or deterministic executor created for one bounded Run.

## Working Set

Small set of resources currently open or needed for active work, selected from a much larger durable Project.
