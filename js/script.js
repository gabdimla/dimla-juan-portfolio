"use strict";
const DATA_URL = "data/portfolio.json";
const $ = (s) => document.querySelector(s);

// Small helper to build elements safely (uses textContent, not innerHTML)
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v);
  }
  kids.forEach((k) => e.append(k));
  return e;
}
const link = (text, href, cls = "", external = true) =>
  el("a", { href, class: cls, ...(external && /^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {}), text });

// ---------- Fetch + error handling ----------
async function loadPortfolio() {
  $("#loading").hidden = false;
  $("#error").hidden = true;
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status} while loading ${DATA_URL}`);
    const data = await response.json();
    renderAll(data);
    $("#main").hidden = false;
    initFeatures();
  } catch (err) {
    console.error(err);
    const box = $("#error");
    box.replaceChildren(
      el("p", { text: "Sorry, the portfolio data could not be loaded. Please check your connection and try again." }),
      el("small", { text: err.message })
    );
    const retry = el("button", { type: "button", class: "btn", text: "Retry" });
    retry.addEventListener("click", loadPortfolio);
    box.append(el("br"), retry);
    box.hidden = false;
  } finally {
    $("#loading").hidden = true;
  }
}

// ---------- Rendering ----------
function renderAll(d) {
  const p = d.personalInfo;
  document.title = `${p.name} | ${p.role}`;
  $("#brand").textContent = p.name;
  renderHero(p);
  renderAbout(p);
  renderSkills(d.skills);
  renderProjects(d.projects);
  renderEducation(d.education);
  renderContact(p, d.socialLinks);
  $("#footer").replaceChildren(el("p", { text: `© ${new Date().getFullYear()} ${p.name}. ${p.footerNote || "All rights reserved."}` }));
}

function renderHero(p) {
  $("#home").replaceChildren(
    el("div", {},
      el("h1", { id: "heroName", text: p.name }),
      el("p", { class: "role", text: p.role }),
      el("p", { text: p.tagline }),
      link(p.ctaText, p.ctaLink, "btn", false)
    ),
    el("img", { src: p.profileImage, alt: p.profileAlt, width: "340", height: "340" })
  );
}

function renderAbout(p) {
  const a = p.about;
  $("#about").replaceChildren(
    el("h2", { id: "aboutTitle", text: "About Me" }),
    el("div", { class: "about-grid" },
      el("div", {},
        el("p", { text: a.intro }),
        el("p", { text: a.background }),
        el("p", {}, el("strong", { text: "Goals: " }), a.goals)
      ),
      el("div", { class: "card" },
        el("h3", { text: "Interests" }),
        el("ul", { class: "chips" }, ...a.interests.map((i) => el("li", { class: "chip", text: i })))
      )
    )
  );
}

function renderSkills(skills) {
  $("#skills").replaceChildren(
    el("h2", { id: "skillsTitle", text: "Skills" }),
    el("div", { class: "grid" }, ...skills.map((s) =>
      el("article", { class: "card" },
        el("h3", { text: s.category }),
        el("ul", { class: "chips" }, ...s.items.map((i) => el("li", { class: "chip", text: i })))
      )))
  );
}

let allProjects = [];
function renderProjects(projects) {
  allProjects = projects;
  const techs = [...new Set(projects.flatMap((p) => p.technologies))].sort();
  const bar = el("div", { class: "filters", role: "group", "aria-label": "Filter projects by technology" });
  ["All", ...techs].forEach((t) => {
    const b = el("button", { type: "button", "data-tech": t, "aria-pressed": t === "All" ? "true" : "false", text: t });
    b.addEventListener("click", () => {
      bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      drawProjects(t);
    });
    bar.append(b);
  });
  $("#projects").replaceChildren(
    el("h2", { id: "projectsTitle", text: "Projects" }),
    bar,
    el("div", { class: "grid", id: "projectGrid" })
  );
  drawProjects("All");
}
function drawProjects(tech) {
  const list = tech === "All" ? allProjects : allProjects.filter((p) => p.technologies.includes(tech));
  $("#projectGrid").replaceChildren(...list.map((p) =>
    el("article", { class: "card project" },
      el("img", { src: p.image, alt: p.imageAlt || `Screenshot or cover of ${p.title}`, loading: "lazy", width: "640", height: "400" }),
      el("div", { class: "body" },
        el("h3", { text: p.title }),
        el("p", { text: p.description }),
        el("ul", { class: "chips" }, ...p.technologies.map((t) => el("li", { class: "chip", text: t }))),
        link(p.linkText || "View project", p.link, "btn")
      ))));
}

function renderEducation(list) {
  $("#education").replaceChildren(
    el("h2", { id: "educationTitle", text: "Education" }),
    ...list.map((e) =>
      el("article", { class: "card edu" },
        el("div", {},
          el("h3", { text: e.institution }),
          el("p", { text: e.program }),
          el("p", { text: e.description })
        ),
        el("span", { class: "years", text: e.years })
      ))
  );
}

function renderContact(p, socials) {
  $("#contact").replaceChildren(
    el("h2", { id: "contactTitle", text: "Contact" }),
    el("p", { text: p.contactMessage || "Let's connect!" }),
    el("ul", { class: "contact-list" },
      el("li", {}, link(p.email, `mailto:${p.email}`, "btn", false)),
      ...socials.map((s) => el("li", {}, link(s.label, s.url, "btn")))
    )
  );
}

// ---------- Interactive features ----------
function initFeatures() {
  // 1. Mobile menu
  const menuBtn = $("#menuBtn"), nav = $("#nav");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  });

  // 2. Back-to-top button
  const top = $("#topBtn");
  window.addEventListener("scroll", () => { top.hidden = window.scrollY < 400; });
  top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // 3. Active navigation highlight
  const links = [...nav.querySelectorAll("a")];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${en.target.id}`));
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  document.querySelectorAll("main > section").forEach((s) => io.observe(s));
  // (4. Project filter is set up in renderProjects)
}

// 5. Dark / light mode (works even before data loads)
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  const theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  $("#themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
}

initTheme();
loadPortfolio();
