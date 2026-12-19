const el = (id) => document.getElementById(id);
const search = el("search");
const mobile = el("mobile");
mobile.add(new Option("Search across all sections", ""));
mobile.options[0].disabled = true;
const nav = document.querySelector("nav");
async function setup() {
  const response = await fetch("/openapi.json");
  if (!response.ok) throw Error("Schema unavailable");
  const schema = await response.json();
  const entries = Object.entries(schema.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, op]) => ({
      path,
      method,
      op,
      tag: op.tags[0],
    })),
  );
  const tags = schema.tags;
  el("version").textContent = "Version " + schema.info.version;
  el("oas").textContent = "OpenAPI " + schema.openapi;
  let section;
  for (const tag of tags) {
    if (section !== tag["x-section"]) {
      section = tag["x-section"];
      const title = document.createElement("h2");
      title.textContent = section;
      nav.append(title);
    }
    const link = document.createElement("a");
    link.href = "#" + encodeURIComponent(tag.name);
    link.textContent = tag.name;
    link.dataset.tag = tag.name;
    const count = document.createElement("span");
    count.textContent = entries.filter((e) => e.tag === tag.name).length;
    link.append(count);
    nav.append(link);
    mobile.add(new Option(tag.name, tag.name));
    link.addEventListener("click", () => {
      search.value = "";
      if (location.hash === link.hash) render();
    });
  }
  let ui;
  function render() {
    const active =
      tags.find((t) => "#" + encodeURIComponent(t.name) === location.hash) ||
      tags[0];
    const term = search.value.trim().toLowerCase();
    const results = entries.filter(({ path, method, op, tag }) =>
      term
        ? [method, path, op.summary, tag].join(" ").toLowerCase().includes(term)
        : tag === active.name,
    );
    const paths = {};
    for (const { path, method, op } of results)
      (paths[path] ??= {})[method] = op;
    for (const link of nav.querySelectorAll("a")) {
      if (!term && active.name === link.dataset.tag)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    mobile.value = term ? "" : active.name;
    el("group").textContent = term ? "Search" : active["x-section"];
    el("heading").textContent = term ? "Search results" : active.name;
    el("intro").textContent = term
      ? results.length
        ? "Matching endpoints across all sections."
        : "No matches. Try a different path, method or topic."
      : active.description;
    el("total").textContent =
      results.length + (results.length === 1 ? " endpoint" : " endpoints");
    document.body.classList.toggle("searching", !!term);
    const spec = {
      ...schema,
      paths,
      tags: tags
        .filter((t) => results.some((e) => e.tag === t.name))
        .map((t) => ({ name: t.name })),
    };
    if (ui) ui.specActions.updateJsonSpec(spec);
    else
      ui = SwaggerUIBundle({
        spec,
        dom_id: "#swagger-ui",
        validatorUrl: null,
        docExpansion: "list",
        defaultModelsExpandDepth: -1,
        displayRequestDuration: true,
        withCredentials: true,
        deepLinking: false,
      });
  }
  mobile.onchange = () => {
    search.value = "";
    const hash = "#" + encodeURIComponent(mobile.value);
    if (location.hash === hash) render();
    else location.hash = hash;
  };
  window.addEventListener("hashchange", () => {
    search.value = "";
    render();
    window.scrollTo(0, 0);
  });
  search.oninput = render;
  render();
}
setup().catch(() => {
  el("heading").textContent = "API reference unavailable";
  el("intro").textContent = "Check the server and reload this page.";
});

