const catalog = {
  enforcement: {
    name: "Enforcement",
    image: "enforcement",
    title: "Which spaces need a closer look?",
    copy: "Compare the floor plan with paid sessions. Check B12 for a valid session, then open B14 to see why it landed in the review queue.",
    alt: "Enforcement dashboard with a floor plan and four sessions for review",
    action: "Open enforcement",
    link: "https://theory-parking.web.app/",
  },
  driver: {
    name: "Driver app",
    image: "arrival",
    title: "Start a session at B12.",
    copy: "Check the hourly rate and start the timer. The iOS walkthrough skips ahead to show the running total and a receipt for 45 minutes of parking.",
    alt: "The iOS app showing B12 on a garage map and a rate of two dollars an hour",
    action: "View iOS source",
    link: "https://github.com/raedamco/Apps",
  },
  admin: {
    name: "Operations",
    image: "admin",
    title: "How full is the garage?",
    copy: "Compare three levels at Riverplace, check the week’s occupancy and find sensors running low on battery. Export a snapshot or switch garages.",
    alt: "Facility dashboard showing occupancy, available spaces and a floor breakdown",
    action: "Open operations",
    link: "https://raedam-internal.web.app/",
  },
  sensor: {
    name: "Sensor simulation",
    image: "sensor",
    title: "Listen for a shorter echo.",
    copy: "Watch a car enter and leave a space. The animation uses simulated measurements processed by Raedam’s local sensor receiver.",
    alt: "Animated ultrasonic sensor measuring the distance to the surface below it",
    action: "View firmware",
    link: "https://github.com/raedamco/Firmware",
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
  preview.setAttribute("aria-label", "Enlarge " + item.name + " screenshot");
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
