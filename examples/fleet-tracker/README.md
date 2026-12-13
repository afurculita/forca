# Custom task tracker (Forca fork)

Forca can show tasks from any tool through a script you write. Add it in
**Settings → Integrations → More task trackers → Add a custom tracker**: give it a name, the
command, its arguments and (optionally) a working folder and environment variables.

## How Forca talks to the script

Forca starts the command once per request, on the host the Settings page points at.

- **stdin**: one JSON object, then end of input: `{"protocol": 1, "method": "search", "params": {...}}`
- **stdout**: one JSON object: `{"result": ...}` on success or `{"error": "message"}` on failure.
- **stderr**: free text. Forca shows the last part of it when stdout is not JSON.
- The script must answer within 30 seconds and print less than 10 MB.

The command runs directly, not through a shell. On Windows, point it at an `.exe` (for example
`node` with the script path as an argument), not at a `.cmd` file.

## Methods

| Method       | Params                                                                               | Result                                                  |
| ------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `describe`   | `{}`                                                                                 | `{ "capabilities": ["search", "get", ...] }`            |
| `sources`    | `{}`                                                                                 | `[{ "id", "label", "group"? }]` (optional; one default) |
| `search`     | `{ sourceId, text?, statusIds?, categories?, assigneeId?, label?, cursor?, limit? }` | `{ "tasks": [Task], "nextCursor": string \| null }`     |
| `get`        | `{ sourceId, id }`                                                                   | `Task`                                                  |
| `update`     | `{ sourceId, id, patch }`                                                            | `Task`                                                  |
| `create`     | `{ sourceId, title, ...patch }`                                                      | `Task`                                                  |
| `comments`   | `{ sourceId, id }`                                                                   | `[{ "id", "author", "body", "createdAt" }]`             |
| `addComment` | `{ sourceId, id, body }`                                                             | `{ "id", "author", "body", "createdAt" }`               |
| `fields`     | `{ sourceId }`                                                                       | `{ "statuses", "people", "labels", "priorities" }`      |

Capabilities are the method names above, except `describe` and `sources`. Forca hides what the
script does not list.

A **Task** is:

```json
{
  "id": "42",
  "key": "OPS-42",
  "title": "Rotate the API keys",
  "description": "Markdown text",
  "status": { "id": "doing", "label": "In progress", "category": "doing" },
  "assignee": { "id": "u1", "name": "Alex" },
  "labels": ["security"],
  "priority": "high",
  "due": "2026-12-31",
  "url": "https://tracker.example.com/OPS-42",
  "createdAt": "2026-12-01T09:00:00Z",
  "updatedAt": "2026-12-13T10:00:00Z"
}
```

Only `id` and `title` are required. A status `category` is `todo`, `doing` or `done`. A `patch`
can hold `title`, `descriptionMarkdown`, `statusId`, `assigneeId`, `labels`, `priority` and `due`.

## Example

`tracker.mjs` keeps tasks in a JSON file and supports every method. Try it:

```sh
echo '{"protocol":1,"method":"describe","params":{}}' | node examples/fleet-tracker/tracker.mjs
```

Settings: command `node`, arguments `/full/path/to/tracker.mjs`, and optionally the environment
variable `TRACKER_FILE=/path/to/tasks.json` (default: `tasks.json` next to the script).
