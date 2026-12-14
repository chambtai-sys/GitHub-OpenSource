const state = { repositories: [], selected: null, activeTab: "issues" };

const repositoryList = document.querySelector("#repository-list");
const dialog = document.querySelector("#create-dialog");
const form = document.querySelector("#create-form");
const repositoryFields = document.querySelector("#repository-fields");
const issueFields = document.querySelector("#issue-fields");
const pullFields = document.querySelector("#pull-fields");

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers }
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || "Request failed");
  return value;
}

async function loadRepositories() {
  state.repositories = await api("/api/repositories");
  repositoryList.innerHTML = state.repositories.map((repository) => `
    <button class="repository-card ${state.selected?.name === repository.name ? "active" : ""}" data-name="${escapeHtml(repository.name)}" type="button">
      <strong>${escapeHtml(repository.name)}</strong>
      <span>${escapeHtml(repository.description || "No description")}</span>
    </button>
  `).join("") || "<p class=\"item-meta\">No repositories yet</p>";
  if (state.selected) selectRepository(state.selected.name);
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

async function selectRepository(name) {
  const repository = state.repositories.find((item) => item.name === name);
  if (!repository) return;
  state.selected = repository;
  document.querySelector("#empty-state").hidden = true;
  document.querySelector("#repository-view").hidden = false;
  document.querySelector("#repository-name").textContent = repository.name;
  document.querySelector("#repository-description").textContent = repository.description || "No description";
  document.querySelector("#repository-visibility").textContent = repository.visibility;
  document.querySelectorAll(".repository-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.name === name);
  });
  await loadTab();
}

async function loadTab() {
  if (!state.selected) return;
  if (state.activeTab === "issues") {
    const issues = await api(`/api/repositories/${encodeURIComponent(state.selected.name)}/issues`);
    document.querySelector("#issues-list").innerHTML = issues.map((issue) => `
      <article class="item">
        <strong>${escapeHtml(issue.title)}</strong>
        <p>${escapeHtml(issue.body || "No description")}</p>
        <div class="item-meta">#${issue.id} · ${issue.state}</div>
      </article>
    `).join("") || "<div class=\"item item-meta\">No issues yet</div>";
  } else {
    const pulls = await api(`/api/repositories/${encodeURIComponent(state.selected.name)}/pulls`);
    document.querySelector("#pulls-list").innerHTML = pulls.map((pull) => `
      <article class="item">
        <strong>${escapeHtml(pull.title)}</strong>
        <p>${escapeHtml(pull.body || "No description")}</p>
        <div class="item-meta">${escapeHtml(pull.source_branch)} → ${escapeHtml(pull.target_branch)} · ${pull.state}</div>
      </article>
    `).join("") || "<div class=\"item item-meta\">No pull requests yet</div>";
  }
}

repositoryList.addEventListener("click", (event) => {
  const card = event.target.closest("[data-name]");
  if (card) selectRepository(card.dataset.name);
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.activeTab = tab.dataset.tab;
    document.querySelectorAll(".tab").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelector("#issues-panel").hidden = state.activeTab !== "issues";
    document.querySelector("#pulls-panel").hidden = state.activeTab !== "pulls";
    loadTab();
  });
});

function openDialog(mode) {
  repositoryFields.hidden = mode !== "repository";
  issueFields.hidden = mode !== "issue";
  pullFields.hidden = mode !== "pull";
  form.dataset.mode = mode;
  document.querySelector("#dialog-title").textContent =
    mode === "repository" ? "Create repository" : mode === "issue" ? "Create issue" : "Create pull request";
  dialog.showModal();
}

document.querySelector("#new-repository").addEventListener("click", () => openDialog("repository"));
document.querySelector("#new-issue").addEventListener("click", () => openDialog("issue"));
document.querySelector("#new-pull").addEventListener("click", () => openDialog("pull"));

form.addEventListener("submit", async (event) => {
  event.preventEvent?.();
  if (event.submitter?.value === "cancel") return;
  event.preventDefault();
  const data = new FormData(form);
  try {
    if (form.dataset.mode === "repository") {
      await api("/api/repositories", {
        method: "POST",
        body: JSON.stringify({ name: data.get("name"), description: data.get("description"), visibility: data.get("visibility") })
      });
      await loadRepositories();
      await selectRepository(String(data.get("name")));
    } else if (form.dataset.mode === "issue") {
      await api(`/api/repositories/${encodeURIComponent(state.selected.name)}/issues`, {
        method: "POST",
        body: JSON.stringify({ title: data.get("title"), body: data.get("body") })
      });
      await loadTab();
    } else {
      await api(`/api/repositories/${encodeURIComponent(state.selected.name)}/pulls`, {
        method: "POST",
        body: JSON.stringify({
          title: data.get("pullTitle"),
          body: data.get("pullBody"),
          source_branch: data.get("source_branch"),
          target_branch: data.get("target_branch")
        })
      });
      await loadTab();
    }
    dialog.close();
    form.reset();
  } catch (error) {
    alert(error.message);
  }
});

loadRepositories();
