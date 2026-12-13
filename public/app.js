const catalog = {
  enforcement: {
    name: "Enforcement",
    image: "enforcement",
    title: "Which spaces need a closer look?",
    copy: "The floor has 30 cars and just four spaces to check. See why the team can skip B12 and take a closer look at B14.",
    alt: "Enforcement dashboard with a floor plan and four sessions for review",
    action: "Open enforcement",
    link: "https://theory-parking.web.app/",
  },
  driver: {
    name: "Driver app",
    image: "arrival",
    title: "Where should I park?",
    copy: "Compare prices, walking times and open spaces near Portland State. Pick a spot by the stairs, start the meter and see the receipt for a 45-minute visit.",
    alt: "Raedam on iPhone comparing three garages near Portland State by hourly rate, walking time and available spaces",
    action: "View iOS source",
    link: "https://github.com/raedamco/Apps",
  },
  admin: {
    name: "Operations",
    image: "admin",
    title: "How full is the garage?",
    copy: "Point the next driver to the floor with the most room. Compare occupancy across three levels, spot low batteries and export a snapshot of all 120 spaces.",
    alt: "Facility dashboard showing occupancy, available spaces and a floor breakdown",
    action: "Open operations",
    link: "https://raedam-internal.web.app/",
  },
  sensor: {
    name: "Sensor lab",
    image: "sensor",
    title: "Could a sensor miss an entire visit?",
    copy: "Try a ten-minute stop and a full day at work. Change how often the sensor scans to see when a delay could cost a fare or keep an empty space off the map.",
    alt: "An overhead parking sensor with a green light above an empty space between two cars",
    action: "Open the sensor lab",
    link: "/lab/",
  },
};
const select = (selector) => document.querySelector(selector);
const tabs = [...document.querySelectorAll("[role=tab]")];
const panel = select("#demo"),
  preview = select(".preview"),
  screenshot = select(".preview img");
function choose(tab) {
  if (location.hash !== "#" + tab.id)
    history.replaceState(null, "", "#" + tab.id);
  const key = tab.id,
    item = catalog[key];
  for (const btn of tabs) {
    btn.setAttribute("aria-selected", String(tab === btn));
    btn.tabIndex = tab === btn ? 0 : -1;
  }
  panel.setAttribute("aria-labelledby", key);
  select(".info h3").textContent = item.title;
  select(".info p").textContent = item.copy;
  select("#launch").href = item.link;
  select("#launch").firstChild.textContent = item.action + " ";
  select(".watch").dataset.film = key;
  select(".watch").href = "media/" + key + ".mp4";
  screenshot.src = "media/" + item.image + ".webp";
  screenshot.alt = item.alt;
  preview.href = screenshot.src;
  preview.setAttribute("aria-label", "Enlarge " + item.name + " image");
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => choose(tab));
  tab.addEventListener("keydown", (event) => {
    const next = {
      ArrowRight: (i + 1) % tabs.length,
      ArrowLeft: (i + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (typeof next !== "number") return;
    event.preventDefault();
    tabs[next].focus();
    choose(tabs[next]);
  });
});
const dialog = select("dialog"),
  video = select("video"),
  image = select("dialog img");
for (const link of document.querySelectorAll("[data-film],.preview")) {
  link.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const film = link.dataset.film;
    image.hidden = !!film;
    video.hidden = !film;
    select("#media-name").textContent =
      film === "raedam"
        ? "Raedam · Product tour"
        : catalog[film || panel.getAttribute("aria-labelledby")].name;
    if (film) video.src = link.href;
    else {
      image.src = screenshot.src;
      image.alt = screenshot.alt;
    }
    dialog.showModal();
    if (film)
      video.play().catch(() => {
        /* Playback remains available from the controls. */
      });
  });
}
select(".bar button").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
dialog.addEventListener("close", () => {
  video.pause();
  video.removeAttribute("src");
  video.load();
  image.removeAttribute("src");
});
function showLinkedDemo() {
  const tab = tabs.find((item) => item.id === location.hash.slice(1));
  if (!tab) return;
  choose(tab);
  select("#demos").scrollIntoView({ behavior: "instant" });
}
showLinkedDemo();
window.addEventListener("hashchange", showLinkedDemo);
