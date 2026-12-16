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

function createRecordingCard(item, index, isIntro = false, recordedDate = null) {
  const card = document.createElement("article");
  card.className = isIntro ? "recording intro-card" : "recording";

  const content = document.createElement("div");
  content.className = "recording-content";

  const top = document.createElement("div");
  top.className = "recording-top";

  const details = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = item.title || (isIntro ? "A note before you listen" : `Recording ${index + 1}`);
  details.append(title);
  if (item.description) {
    const description = document.createElement("p");
    description.textContent = item.description;
    details.append(description);
  }
  top.append(details);

  const player = document.createElement("audio");
  player.controls = true;
  player.preload = "metadata";
  const source = document.createElement("source");
  source.src = item.file;
  const mimeType = getAudioMimeType(item.file);
  if (mimeType) source.type = mimeType;
  player.append(source);

  const downloadRow = document.createElement("div");
  downloadRow.className = "download-row";
  const download = document.createElement("a");
  const filename = getAudioFilename(item.file);
  download.href = item.file;
  download.download = filename;
  if (isIntro) download.classList.add("download-intro-button");
  const defaultDownloadLabel = isIntro ? "Download intro ↓" : `Download recording ${filename}`;
  if (isIntro) {
    download.textContent = defaultDownloadLabel;
  } else {
    download.classList.add("download-recording-icon");
    download.setAttribute("aria-label", defaultDownloadLabel);
    download.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 19h14" /></svg>';
  }
  download.addEventListener("click", () => {
    window.clearTimeout(download.resetTimer);
    download.classList.remove("is-success");
    download.classList.add("is-starting");
    if (isIntro) {
      download.textContent = "Starting download…";
    } else {
      download.setAttribute("aria-label", `Downloading ${filename}`);
    }
    window.setTimeout(() => {
      download.classList.remove("is-starting");
      download.classList.add("is-success");
      if (isIntro) {
        download.textContent = "Download requested ✓";
      } else {
        download.setAttribute("aria-label", `Download requested: ${filename}`);
      }
      download.resetTimer = window.setTimeout(() => {
        download.classList.remove("is-success");
        if (isIntro) {
          download.textContent = defaultDownloadLabel;
        } else {
          download.setAttribute("aria-label", defaultDownloadLabel);
        }
      }, 1500);
    }, 220);
  });
  downloadRow.append(download);

  top.classList.add("recording-top-with-download");
  top.append(downloadRow);
  content.append(top, player);

  if (isIntro) {
    card.append(content);
  } else {
    const date = document.createElement("time");
    date.className = "recording-date";
    if (recordedDate) {
      date.dateTime = recordedDate.toISOString().slice(0, 10);
      date.textContent = new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        timeZone: "UTC",
      }).format(recordedDate);
    } else {
      date.textContent = "Undated";
    }
    card.append(date, content);
  }
  return card;
}

function getAudioPath(filePath) {
  let path;
  try {
    path = new URL(filePath, document.baseURI).pathname;
  } catch {
    path = String(filePath || "").split(/[?#]/, 1)[0];
  }
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function getAudioFilename(filePath) {
  return getAudioPath(filePath).split("/").pop() || "voice-note.mp3";
}

function getAudioMimeType(filePath) {
  const extension = getAudioFilename(filePath).split(".").pop().toLowerCase();
  const mimeTypes = {
    m4a: "audio/mp4",
    mp4: "audio/mp4",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    ogg: "audio/ogg",
    oga: "audio/ogg",
    webm: "audio/webm",
  };
  return mimeTypes[extension] || "";
}

function getRecordingDate(filePath) {
  const match = getAudioPath(filePath).match(/(?:^|\/)(\d{4})[-_/]?(\d{2})[-_/]?(\d{2})(?=[^0-9]|$)/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date;
}

function groupRecordingsByMonth(recordings) {
  const groups = new Map();

  recordings.forEach((item, index) => {
    const date = getRecordingDate(item.file);
    const key = date ? date.toISOString().slice(0, 7) : "other";
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        date: date ? new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)) : null,
        title: date
          ? new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(date)
          : "Other recordings",
        items: [],
      });
    }
    groups.get(key).items.push({ item, index, date });
  });

  return [...groups.values()]
    .sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date - b.date;
    })
    .map((group) => ({
      ...group,
      items: group.items.sort((a, b) => (a.date && b.date ? a.date - b.date : 0) || a.index - b.index),
    }));
}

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

async function loadRecordings() {
  try {
    const response = await fetch("recordings.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load recordings list");
    const data = await response.json();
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
        const section = document.createElement("section");
        section.className = "recording-month";

        const heading = document.createElement("h2");
        heading.className = "month-heading";
        const panel = document.createElement("div");
        panel.className = "recording-list-wrap";
        panel.id = `recordings-${group.key}`;
        panel.setAttribute("aria-hidden", "true");
        panel.inert = true;

        const list = document.createElement("div");
        list.className = "recording-list";
        group.items.forEach(({ item, index, date }, entryIndex) => {
          const card = createRecordingCard(item, index, false, date);
          card.style.setProperty("--entry-index", Math.min(entryIndex, 8));
          list.append(card);
        });
        panel.append(list);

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
        count.textContent = `${group.items.length} ${group.items.length === 1 ? "voice note" : "voice notes"}`;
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

function createEmptyMessage(message) {
  const empty = document.createElement("div");
  empty.className = "empty";
  empty.textContent = message;
  return empty;
}

function createCrc32Table() {
  return Array.from({ length: 256 }, (_, value) => {
    let crc = value;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
    }
    return crc >>> 0;
  });
}

const CRC32_TABLE = createCrc32Table();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let localOffset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = file.bytes;
    const checksum = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, data.length, true);
    localView.setUint32(22, data.length, true);
    localView.setUint16(26, name.length, true);
    local.set(name, 30);
    localParts.push(local, data);

    const central = new Uint8Array(46 + name.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, dosTime, true);
    centralView.setUint16(14, dosDate, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, data.length, true);
    centralView.setUint32(24, data.length, true);
    centralView.setUint16(28, name.length, true);
    centralView.setUint32(42, localOffset, true);
    central.set(name, 46);
    centralParts.push(central);

    localOffset += local.length + data.length;
  }

  const centralSize = centralParts.reduce((total, part) => total + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, localOffset, true);

  return new Blob([...localParts, ...centralParts, end], { type: "application/zip" });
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
      if (!audioResponse.ok) throw new Error(`Could not download ${getAudioFilename(entry.file)}`);
      return {
        name: getAudioFilename(entry.file),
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
  } catch (error) {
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
