import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { mkdirSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { DatabaseSync } from "node:sqlite";

const publicDirectory = join(process.cwd(), "public");

function json(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(value));
}

function sendError(response, status, message) {
  json(response, status, { error: message });
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  if (!body) return {};
  try {
    return JSON.parse(body);
  } catch {
    throw new Error("Invalid JSON");
  }
}

export function createApp(database = new DatabaseSync(process.env.DATABASE_PATH || "data/app.sqlite")) {
  mkdirSync("data", { recursive: true });
  database.exec(`
    CREATE TABLE IF NOT EXISTS repositories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'public',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repository_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      FOREIGN KEY(repository_id) REFERENCES repositories(id)
    );
    CREATE TABLE IF NOT EXISTS pull_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repository_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      source_branch TEXT NOT NULL,
      target_branch TEXT NOT NULL DEFAULT 'main',
      state TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      FOREIGN KEY(repository_id) REFERENCES repositories(id)
    );
  `);

  const insertRepository = database.prepare(
    "INSERT INTO repositories (name, description, visibility, created_at) VALUES (?, ?, ?, ?)"
  );
  const insertIssue = database.prepare(
    "INSERT INTO issues (repository_id, title, body, state, created_at) VALUES (?, ?, ?, 'open', ?)"
  );
  const insertPullRequest = database.prepare(
    "INSERT INTO pull_requests (repository_id, title, body, source_branch, target_branch, state, created_at) VALUES (?, ?, ?, ?, ?, 'open', ?)"
  );

  return createServer(async (request, response) => {
    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
    const path = normalize(url.pathname).replace(/^[/\\]+/, "");

    try {
      if (request.method === "GET" && path === "api/repositories") {
        return json(response, 200, database.prepare(
          "SELECT id, name, description, visibility, created_at FROM repositories ORDER BY id DESC"
        ).all());
      }

      if (request.method === "POST" && path === "api/repositories") {
        const body = await readJson(request);
        const name = String(body.name || "").trim();
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(name)) {
          return sendError(response, 400, "Repository name is invalid");
        }
        const description = String(body.description || "").trim();
        const visibility = body.visibility === "private" ? "private" : "public";
        try {
          const result = insertRepository.run(name, description, visibility, new Date().toISOString());
          return json(response, 201, { id: Number(result.lastInsertRowid), name, description, visibility });
        } catch (error) {
          if (String(error).includes("UNIQUE")) return sendError(response, 409, "Repository already exists");
          throw error;
        }
      }

      const issueMatch = path.match(/^api\/repositories\/([^/]+)\/issues$/);
      if (issueMatch) {
        const name = decodeURIComponent(issueMatch[1]);
        const repository = database.prepare("SELECT id FROM repositories WHERE name = ?").get(name);
        if (!repository) return sendError(response, 404, "Repository not found");
        if (request.method === "GET") {
          return json(response, 200, database.prepare(
            "SELECT id, title, body, state, created_at FROM issues WHERE repository_id = ? ORDER BY id DESC"
          ).all(repository.id));
        }
        if (request.method === "POST") {
          const body = await readJson(request);
          const title = String(body.title || "").trim();
          if (!title) return sendError(response, 400, "Issue title is required");
          const result = insertIssue.run(repository.id, title, String(body.body || "").trim(), new Date().toISOString());
          return json(response, 201, { id: Number(result.lastInsertRowid), title, state: "open" });
        }
      }

      const pullMatch = path.match(/^api\/repositories\/([^/]+)\/pulls$/);
      if (pullMatch) {
        const name = decodeURIComponent(pullMatch[1]);
        const repository = database.prepare("SELECT id FROM repositories WHERE name = ?").get(name);
        if (!repository) return sendError(response, 404, "Repository not found");
        if (request.method === "GET") {
          return json(response, 200, database.prepare(
            "SELECT id, title, body, source_branch, target_branch, state, created_at FROM pull_requests WHERE repository_id = ? ORDER BY id DESC"
          ).all(repository.id));
        }
        if (request.method === "POST") {
          const body = await readJson(request);
          const title = String(body.title || "").trim();
          const sourceBranch = String(body.source_branch || "").trim();
          if (!title || !sourceBranch) return sendError(response, 400, "Title and source branch are required");
          const result = insertPullRequest.run(
            repository.id, title, String(body.body || "").trim(), sourceBranch,
            String(body.target_branch || "main").trim(), new Date().toISOString()
          );
          return json(response, 201, { id: Number(result.lastInsertRowid), title, state: "open" });
        }
      }

      if (request.method === "GET" && path.startsWith("api/")) {
        return sendError(response, 404, "Not found");
      }

      const requestedFile = path === "" ? "index.html" : path;
      const filePath = join(publicDirectory, requestedFile);
      if (!filePath.startsWith(publicDirectory)) return sendError(response, 403, "Forbidden");
      const content = await readFile(filePath);
      const types = {
        ".html": "text/html",
        ".css": "text/css",
        ".js": "text/javascript",
        ".svg": "image/svg+xml"
      };
      response.writeHead(200, { "Content-Type": types[extname(filePath)] || "application/octet-stream" });
      response.end(content);
    } catch (error) {
      if (error.code === "ENOENT") return sendError(response, 404, "Not found");
      sendError(response, 500, "Internal server error");
    }
  });
}

if (process.argv[1]?.endsWith("server.js")) {
  const port = Number(process.env.PORT || 3000);
  const server = createApp();
  server.listen(port, () => console.log(`GitHub-OpenSource listening on http://localhost:${port}`));
}
