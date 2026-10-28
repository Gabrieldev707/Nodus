# Nodus MCP local adapter

MCP stdio adapter for the running Nodus desktop application. This process never opens the project SQLite database. Calls go through an authenticated local broker and a per-connection project/access grant.

The desktop Connections page generates the project-scoped Claude Code command and a JSON configuration for other stdio clients. Credentials are Windows DPAPI-protected per connection; the command contains only a connection reference and owned data-directory path. Windows is the currently implemented protected-storage platform. The app must be running with MCP explicitly enabled.

## Reproducible isolated build

Keep the frozen workspace manifests and lockfiles intact. Copy build-dependencies/package.json and build-dependencies/pnpm-lock.yaml to a separate build dependency directory, then install there with scripts disabled. The standalone dependencies are pinned independently from the frozen workspace.

Run with Node 24.19.0 and its matching license:

```text
node packages/mcp-server/build.mjs <isolated-dependency-directory> <output-directory> <node.exe> packages/mcp-server/NODE_RUNTIME_LICENSE.txt
node packages/mcp-server/package.mjs <isolated-Nodus-package> <output-directory>
```

The output includes the bundled SDK adapter, an explicit Node runtime, dependency notices, runtime license and hashes. No global Node installation is required by the end user. Package only into a closed, isolated review directory; do not replace files in the user's running application.

The committed license matches Node v24.19.0. A runtime upgrade requires a matching license/provenance update and repeat qualification. SDK 1.32.1 provides an explicitly qualified v1 protocol profile; this does not claim all MCP clients or protocol revisions are supported.

## Authority and lifecycle

Access levels: READ, ORGANIZE, AGENTS, EXECUTE. Discovery and every call are checked against the active connection and project. EXECUTE permits requesting local human review; no MCP tool can approve itself. The Core checks the actor grant again immediately before dispatch, after its existing permission/profile/contract checks.

Writes require requestId and object revisions. An interrupted request is never replayed automatically; its durable status becomes INDETERMINATE or NEEDS_REVIEW. Query nodus_get_request and review locally before creating another request. A successful cached result is historical; get the object/task again for its current state.

Disabling/pausing/revoking closes connections and blocks further operations. It does not undo committed changes or kill an already running CLI task. Cancellation remains an explicit action in the owned agent session. Existing project access and provider credentials are independent of MCP.

Audit events carry an mcp:<connection-id> actor, project, operation and entity IDs. Reviewed runs also carry actor/task metadata. This is the attribution foundation for a future per-agent diff; it is not a per-agent Git/worktree implementation.

The build manifests are intentionally nested under build-dependencies so the frozen workspace packages/* glob does not discover another importer or invalidate its lockfile. Do not add a package.json at packages/mcp-server itself.
