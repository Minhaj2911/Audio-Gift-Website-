import { createRecordingCard } from "./audio-player.js";
import { countPhotoMedia, createPhotoCarousel } from "./photo-gallery.js?v=20261229-1";
import { createEmptyMessage, formatCount, getFileName, groupRecordingsByMonth } from "./archive-utils.js";
import { makeZip } from "./zip-download.js";

// Change this to your chosen password before publishing.
// This is a friendly entry screen, not real security: the password is visible in the site files.
const ARCHIVE_PASSWORD = "joyride";
const REMEMBER_KEY = "littleAudioArchiveUnlocked";
const THEME_KEY = "littleAudioArchiveTheme";
const ANIMATIONS_KEY = "littleAudioArchiveAnimations";

const gate = document.getElementById("gate");
const themeToggle = document.getElementById("theme-toggle");
const animationToggle = document.getElementById("animation-toggle");
const archive = document.getElementById("archive");
const form = document.getElementById("password-form");
const logoutButton = document.getElementById("logout-button");
const passwordInput = document.getElementById("password");
const passwordError = document.getElementById("password-error");
const introContainer = document.getElementById("intro-recording");
const recordingsContainer = document.getElementById("recordings");
const collapseAllButton = document.getElementById("collapse-all-button");
const backToMonthsButton = document.getElementById("back-to-months-button");
const downloadAllButton = document.getElementById("download-all-button");
const downloadAllLabel = document.getElementById("download-all-label");
const downloadAllIcon = document.getElementById("download-all-icon");
const downloadAllStatus = document.getElementById("download-all-status");
function readPreference(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The current page still works; the preference just will not persist.
  }
}

function removePreference(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Logging out still works when browser storage is unavailable.
  }
}

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.setAttribute("aria-checked", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isDark ? "#211d1e" : "#f6f1ed";
}

const savedTheme = readPreference(THEME_KEY) === "dark" ? "dark" : "light";
setTheme(savedTheme);

function setAnimationsEnabled(enabled) {
  document.documentElement.dataset.animations = enabled ? "on" : "off";
  animationToggle.setAttribute("aria-checked", String(enabled));
  animationToggle.setAttribute("aria-label", enabled ? "Turn animations off" : "Turn animations on");
}

const savedAnimationsEnabled = readPreference(ANIMATIONS_KEY) !== "off";
setAnimationsEnabled(savedAnimationsEnabled);

animationToggle.addEventListener("click", () => {
  const enabled = animationToggle.getAttribute("aria-checked") !== "true";
  setAnimationsEnabled(enabled);
  writePreference(ANIMATIONS_KEY, enabled ? "on" : "off");
});

themeToggle.addEventListener("click", () => {
  const nextTheme = themeToggle.getAttribute("aria-checked") === "true" ? "light" : "dark";
  setTheme(nextTheme);
  writePreference(THEME_KEY, nextTheme);
});

function showArchive() {
  gate.classList.add("hidden");
  archive.classList.remove("is-entering");
  archive.classList.remove("hidden");
  void archive.offsetWidth;
  archive.classList.add("is-entering");
  loadRecordings();
}

archive.addEventListener("animationend", (event) => {
  if (event.animationName === "archive-content-enter") {
    archive.classList.remove("is-entering");
  }
});

function logout() {
  removePreference(REMEMBER_KEY);

  archive.classList.add("hidden");
  gate.classList.remove("hidden");

  passwordInput.value = "";
  passwordError.textContent = "";
}

logoutButton.addEventListener("click", logout);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const enteredPassword = passwordInput.value;

  if (enteredPassword.trim().toLowerCase() === ARCHIVE_PASSWORD.trim().toLowerCase()) {
    writePreference(REMEMBER_KEY, "yes");
    passwordError.textContent = "";
    showArchive();
  } else {
    passwordError.textContent = "Hint: Cortis - 'Day to night, ride, we're on a _______";
    passwordInput.select();
  }
});

function updateCollapseAllButton() {
  const hasExpandedGroup = [...recordingsContainer.querySelectorAll(".month-toggle")]
    .some((toggle) => toggle.getAttribute("aria-expanded") === "true");
  collapseAllButton.disabled = !hasExpandedGroup;
}

function setMonthExpanded(toggle, panel, expanded) {
  toggle.setAttribute("aria-expanded", String(expanded));
  panel.setAttribute("aria-hidden", String(!expanded));
  panel.inert = !expanded;
  panel.classList.toggle("is-open", expanded);
}

collapseAllButton.addEventListener("click", () => {
  recordingsContainer.querySelectorAll('.month-toggle[aria-expanded="true"]').forEach((toggle) => {
    const month = toggle.closest(".recording-month");
    const panel = month?.querySelector(".recording-list-wrap");
    if (panel) setMonthExpanded(toggle, panel, false);
  });
  updateCollapseAllButton();
});

backToMonthsButton?.addEventListener("click", () => {
  document.querySelector(".recordings-heading-row")?.scrollIntoView({ behavior: "smooth", block: "start" });
});

let backToMonthsFrame = 0;
window.addEventListener("scroll", () => {
  if (!backToMonthsButton || backToMonthsFrame) return;
  backToMonthsFrame = requestAnimationFrame(() => {
    backToMonthsFrame = 0;
    const heading = document.querySelector(".recordings-heading-row");
    const downloadBounds = downloadAllButton.getBoundingClientRect();
    const downloadIsVisible = downloadBounds.top < window.innerHeight && downloadBounds.bottom > 0;
    backToMonthsButton.classList.toggle("is-visible", Boolean(heading && heading.getBoundingClientRect().bottom < 0 && !downloadIsVisible));
  });
}, { passive: true });

async function loadRecordings() {
  try {
    const response = await fetch("recordings.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load recordings list");
    const data = await response.json();
    let photoManifest = {};
    try {
      const photoResponse = await fetch("photos.json", { cache: "no-store" });
      if (photoResponse.ok) photoManifest = await photoResponse.json();
    } catch {
      photoManifest = {};
    }
    const intro = Array.isArray(data) ? null : data.intro;
    const recordings = Array.isArray(data) ? data : (data.recordings || []);

    introContainer.replaceChildren();
    if (intro && intro.file) {
      introContainer.append(createRecordingCard(intro, 0, true));
    } else {
      const emptyIntro = document.createElement("div");
      emptyIntro.className = "empty intro-placeholder";
      emptyIntro.textContent = "A little introduction will appear here soon.";
      introContainer.append(emptyIntro);
    }

    recordingsContainer.replaceChildren();
    if (!recordings.length) {
      recordingsContainer.append(createEmptyMessage("Your recordings will appear here soon."));
    } else {
      groupRecordingsByMonth(recordings).forEach((group) => {
        const monthPhotoEntries = photoManifest[group.key] || [];
        const mediaCounts = countPhotoMedia(monthPhotoEntries);
        const section = document.createElement("section");
        section.className = "recording-month";

        const heading = document.createElement("h2");
        heading.className = "month-heading";
        const panel = document.createElement("div");
        panel.className = "recording-list-wrap";
        panel.id = `recordings-${group.key}`;
        panel.setAttribute("aria-hidden", "true");
        panel.inert = true;

        const panelContent = document.createElement("div");
        panelContent.className = "recording-month-panel-content";
        const list = document.createElement("div");
        list.className = "recording-list";
        group.items.forEach(({ item, index, date }, entryIndex) => {
          const card = createRecordingCard(item, index, false, date);
          card.style.setProperty("--entry-index", Math.min(entryIndex, 8));
          list.append(card);
        });
        panelContent.append(createPhotoCarousel(monthPhotoEntries), list);
        panel.append(panelContent);

        const toggle = document.createElement("button");
        toggle.className = "month-toggle";
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.id = `month-toggle-${group.key}`;
        toggle.setAttribute("aria-controls", panel.id);
        panel.setAttribute("aria-labelledby", toggle.id);

        const title = document.createElement("span");
        title.className = "month-title";
        title.textContent = group.title;
        const count = document.createElement("span");
        count.className = "month-count";
        const voiceCount = document.createElement("span");
        voiceCount.textContent = formatCount(group.items.length, "voice note", "voice notes");
        count.append(voiceCount);
        if (mediaCounts.photos || mediaCounts.videos) {
          const mediaCount = document.createElement("span");
          mediaCount.className = "month-media-count";
          const mediaParts = [];
          if (mediaCounts.photos) mediaParts.push(formatCount(mediaCounts.photos, "photo"));
          if (mediaCounts.videos) mediaParts.push(formatCount(mediaCounts.videos, "video"));
          mediaCount.textContent = mediaParts.join(" · ");
          count.append(mediaCount);
        }
        const chevron = document.createElement("span");
        chevron.className = "month-chevron";
        chevron.setAttribute("aria-hidden", "true");
        chevron.textContent = "›";

        toggle.append(title, count, chevron);
        toggle.addEventListener("click", () => {
          const expanded = toggle.getAttribute("aria-expanded") === "true";
          setMonthExpanded(toggle, panel, !expanded);
          updateCollapseAllButton();
        });
        heading.append(toggle);

        section.append(heading, panel);
        recordingsContainer.append(section);
      });
    }

    updateCollapseAllButton();
    downloadAllButton.disabled = !intro?.file && recordings.length === 0;
  } catch {
    introContainer.replaceChildren();
    recordingsContainer.replaceChildren(createEmptyMessage("The recordings list could not be loaded. Please check the site files."));
    collapseAllButton.disabled = true;
    downloadAllButton.disabled = true;
  }
}

async function downloadAllRecordings() {
  window.clearTimeout(downloadAllButton.resetTimer);
  downloadAllButton.disabled = true;
  downloadAllButton.classList.add("is-loading");
  downloadAllButton.setAttribute("aria-busy", "true");
  downloadAllLabel.textContent = "Preparing your voice notes";
  downloadAllIcon.textContent = "";
  downloadAllStatus.textContent = "Preparing your downloads…";
  let succeeded = false;

  try {
    const response = await fetch("recordings.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load recordings list");
    const data = await response.json();
    const entries = [];
    if (!Array.isArray(data) && data.intro?.file) entries.push(data.intro);
    entries.push(...(Array.isArray(data) ? data : (data.recordings || [])));

    const files = await Promise.all(entries.map(async (entry) => {
      const audioResponse = await fetch(entry.file);
      if (!audioResponse.ok) throw new Error(`Could not download ${getFileName(entry.file)}`);
      return {
        name: getFileName(entry.file),
        bytes: new Uint8Array(await audioResponse.arrayBuffer()),
      };
    }));

    if (!files.length) throw new Error("There are no voice notes to download yet.");
    const zip = makeZip(files);
    const downloadUrl = URL.createObjectURL(zip);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = "all-voice-notes.zip";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
    downloadAllStatus.textContent = "Your voice notes are ready to save.";
    succeeded = true;
  } catch {
    downloadAllStatus.textContent = "The voice notes could not be bundled. Please try again.";
  } finally {
    downloadAllButton.disabled = false;
    downloadAllButton.classList.remove("is-loading");
    downloadAllButton.classList.toggle("is-success", succeeded);
    downloadAllButton.removeAttribute("aria-busy");
    downloadAllLabel.textContent = succeeded ? "Downloads ready" : "Try downloading again";
    downloadAllIcon.textContent = succeeded ? "✓" : "↓";
    downloadAllButton.resetTimer = window.setTimeout(() => {
      downloadAllButton.classList.remove("is-success");
      downloadAllLabel.textContent = "Download all voice notes";
      downloadAllIcon.textContent = "↓";
    }, 1800);
  }
}

downloadAllButton.addEventListener("click", downloadAllRecordings);

if (readPreference(REMEMBER_KEY) === "yes") {
  showArchive();
}
