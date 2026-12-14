import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../src/server.js";

async function withServer(run) {
  const database = new DatabaseSync(":memory:");
  const server = createApp(database);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("creates and lists repositories", async () => {
  await withServer(async (baseUrl) => {
    const created = await fetch(`${baseUrl}/api/repositories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "demo", description: "Demo project", visibility: "public" })
    });
    assert.equal(created.status, 201);

    const response = await fetch(`${baseUrl}/api/repositories`);
    assert.equal(response.status, 200);
    const repositories = await response.json();
    assert.deepEqual(repositories.map((item) => item.name), ["demo"]);
  });
});

test("rejects duplicate repositories", async () => {
  await withServer(async (baseUrl) => {
    const options = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "demo" })
    };
    assert.equal((await fetch(`${baseUrl}/api/repositories`, options)).status, 201);
    assert.equal((await fetch(`${baseUrl}/api/repositories`, options)).status, 409);
  });
});

test("creates issues and pull requests", async () => {
  await withServer(async (baseUrl) => {
    await fetch(`${baseUrl}/api/repositories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "demo" })
    });

    const issue = await fetch(`${baseUrl}/api/repositories/demo/issues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Add documentation", body: "Write setup docs" })
    });
    assert.equal(issue.status, 201);

    const pull = await fetch(`${baseUrl}/api/repositories/demo/pulls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Update docs", source_branch: "docs", target_branch: "main" })
    });
    assert.equal(pull.status, 201);

    const issues = await (await fetch(`${baseUrl}/api/repositories/demo/issues`)).json();
    const pulls = await (await fetch(`${baseUrl}/api/repositories/demo/pulls`)).json();
    assert.equal(issues[0].title, "Add documentation");
    assert.equal(pulls[0].title, "Update docs");
  });
});
