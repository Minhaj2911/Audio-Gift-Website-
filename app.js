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
const AUDIO_MIME_TYPES = {
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  webm: "audio/webm",
};
const RECORDING_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});
const RECORDING_MONTH_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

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

function formatAudioTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function createIconButton(className, label, iconMarkup) {
  const button = document.createElement("button");
  button.className = className;
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.innerHTML = iconMarkup;
  return button;
}

function updatePlayerTimes(audio, seek, currentTime, duration) {
  currentTime.textContent = formatAudioTime(audio.currentTime);
  duration.textContent = formatAudioTime(audio.duration);

  const percentage = Number.isFinite(audio.duration) && audio.duration > 0
    ? (audio.currentTime / audio.duration) * 100
    : 0;
  seek.value = String(Math.round(percentage * 10));
  seek.style.setProperty("--progress", `${percentage}%`);
  seek.setAttribute("aria-valuetext", `${currentTime.textContent} of ${duration.textContent}`);
}

function setPlayerPlayingState(button, title, isPlaying) {
  button.classList.toggle("is-playing", isPlaying);
  button.setAttribute("aria-label", `${isPlaying ? "Pause" : "Play"} ${title}`);
}

function setPlayerMenuOpen(button, menu, isOpen) {
  menu.hidden = !isOpen;
  button.setAttribute("aria-expanded", String(isOpen));
}

function closePlayerMenus(except = null, restoreFocus = false) {
  document.querySelectorAll(".player-more").forEach((container) => {
    if (container === except) return;
    const button = container.querySelector(".player-more-button");
    const menu = container.querySelector(".player-menu");
    if (!menu || menu.hidden) return;
    setPlayerMenuOpen(button, menu, false);
    if (restoreFocus) button.focus();
  });
}

function createPlaybackMenu(audio, title) {
  const container = document.createElement("div");
  container.className = "player-more";

  const button = createIconButton(
    "player-more-button",
    `Playback speed for ${title}`,
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>',
  );
  button.setAttribute("aria-expanded", "false");

  const menu = document.createElement("div");
  menu.className = "player-menu";
  menu.hidden = true;
  menu.setAttribute("aria-label", `Playback speed for ${title}`);

  const menuTitle = document.createElement("span");
  menuTitle.className = "player-menu-title";
  menuTitle.textContent = "Playback speed";

  const speedOptions = document.createElement("div");
  speedOptions.className = "player-speeds";
  [0.75, 1, 1.25, 1.5, 2].forEach((rate) => {
    const option = document.createElement("button");
    option.className = "player-speed";
    option.type = "button";
    option.textContent = `${rate}×`;
    option.setAttribute("aria-pressed", String(rate === 1));
    option.addEventListener("click", () => {
      audio.playbackRate = rate;
      speedOptions.querySelectorAll(".player-speed").forEach((speed) => {
        speed.setAttribute("aria-pressed", String(speed === option));
      });
      setPlayerMenuOpen(button, menu, false);
    });
    speedOptions.append(option);
  });

  menu.append(menuTitle, speedOptions);
  button.addEventListener("click", () => setPlayerMenuOpen(button, menu, menu.hidden));
  container.append(button, menu);
  return container;
}

function createDownloadLink(item, isIntro) {
  const filename = getAudioFilename(item.file);
  const link = document.createElement("a");
  const defaultLabel = `${isIntro ? "Download intro" : "Download recording"} ${filename}`;

  link.href = item.file;
  link.download = filename;
  link.className = "download-recording-icon";
  link.setAttribute("aria-label", defaultLabel);
  link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 19h14" /></svg>';
  link.addEventListener("click", () => {
    window.clearTimeout(link.resetTimer);
    link.classList.remove("is-success");
    link.classList.add("is-starting");
    link.setAttribute("aria-label", `Downloading ${filename}`);

    window.setTimeout(() => {
      link.classList.remove("is-starting");
      link.classList.add("is-success");
      link.setAttribute("aria-label", `Download requested: ${filename}`);
      link.resetTimer = window.setTimeout(() => {
        link.classList.remove("is-success");
        link.setAttribute("aria-label", defaultLabel);
      }, 1500);
    }, 220);
  });

  return link;
}

function createAudioPlayer(item, title) {
  const player = document.createElement("div");
  player.className = "custom-player";
  player.setAttribute("role", "group");
  player.setAttribute("aria-label", `Audio controls for ${title}`);

  const audio = document.createElement("audio");
  audio.className = "audio-source";
  audio.preload = "metadata";
  audio.setAttribute("aria-hidden", "true");
  audio.tabIndex = -1;
  const source = document.createElement("source");
  source.src = item.file;
  const mimeType = getAudioMimeType(item.file);
  if (mimeType) source.type = mimeType;
  audio.append(source);

  const playButton = createIconButton(
    "player-play",
    `Play ${title}`,
    '<svg class="player-play-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12l10-6z" /></svg><svg class="player-pause-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM15 5h4v14h-4z" /></svg>',
  );
  playButton.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        status.textContent = "This recording could not be played.";
      }
    } else {
      audio.pause();
    }
  });

  const progress = document.createElement("div");
  progress.className = "player-progress";
  const seek = document.createElement("input");
  seek.className = "player-seek";
  seek.type = "range";
  seek.min = "0";
  seek.max = "1000";
  seek.value = "0";
  seek.setAttribute("aria-label", `Seek within ${title}`);
  seek.setAttribute("aria-valuetext", "0:00 of 0:00");
  const times = document.createElement("div");
  times.className = "player-times";
  const currentTime = document.createElement("span");
  currentTime.textContent = "0:00";
  const duration = document.createElement("span");
  duration.textContent = "0:00";
  times.append(currentTime, duration);
  progress.append(seek, times);

  const volumeButton = createIconButton(
    "player-volume",
    `Mute ${title}`,
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="volume-speaker" d="M4 9v6h4l5 4V5L8 9z" /><path class="volume-wave" d="M16 9a5 5 0 0 1 0 6m2-9a8 8 0 0 1 0 12" /><path class="volume-muted" d="m16 9 5 6m0-6-5 6" /></svg>',
  );
  volumeButton.setAttribute("aria-pressed", "false");
  volumeButton.addEventListener("click", () => {
    audio.muted = !audio.muted;
    const muted = audio.muted;
    volumeButton.setAttribute("aria-pressed", String(muted));
    volumeButton.setAttribute("aria-label", `${muted ? "Unmute" : "Mute"} ${title}`);
  });

  const more = createPlaybackMenu(audio, title);

  const status = document.createElement("span");
  status.className = "player-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  audio.addEventListener("loadedmetadata", () => {
    updatePlayerTimes(audio, seek, currentTime, duration);
    status.textContent = "";
  });
  audio.addEventListener("durationchange", () => {
    updatePlayerTimes(audio, seek, currentTime, duration);
  });
  audio.addEventListener("timeupdate", () => {
    updatePlayerTimes(audio, seek, currentTime, duration);
  });
  seek.addEventListener("input", () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    audio.currentTime = (Number(seek.value) / Number(seek.max)) * audio.duration;
    seek.style.setProperty("--progress", `${(Number(seek.value) / Number(seek.max)) * 100}%`);
  });
  audio.addEventListener("play", () => {
    document.querySelectorAll(".audio-source").forEach((otherAudio) => {
      if (otherAudio !== audio) otherAudio.pause();
    });
    setPlayerPlayingState(playButton, title, true);
    status.textContent = "";
  });
  audio.addEventListener("pause", () => {
    setPlayerPlayingState(playButton, title, false);
  });
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    setPlayerPlayingState(playButton, title, false);
  });
  audio.addEventListener("error", () => {
    status.textContent = "This recording could not be loaded.";
  });

  player.append(audio, playButton, progress, volumeButton, more, status);
  return player;
}

document.addEventListener("click", (event) => {
  const activeMenu = event.target instanceof Element ? event.target.closest(".player-more") : null;
  closePlayerMenus(activeMenu);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closePlayerMenus(null, true);
});

function createRecordingCard(item, index, isIntro = false, recordedDate = null) {
  const card = document.createElement("article");
  card.className = isIntro ? "recording intro-card" : "recording";

  const content = document.createElement("div");
  content.className = "recording-content";

  const top = document.createElement("div");
  top.className = "recording-top";

  const title = document.createElement("h2");
  title.textContent = item.title || (isIntro ? "A note before you listen" : `Recording ${index + 1}`);
  const titleRow = document.createElement("div");
  titleRow.className = "recording-title-row";
  titleRow.append(title);
  if (item.description) {
    const description = document.createElement("p");
    description.textContent = item.description;
    description.className = "recording-description";
    top.append(titleRow, description);
  } else {
    top.append(titleRow);
  }

  const player = createAudioPlayer(item, title.textContent);

  const downloadRow = document.createElement("div");
  downloadRow.className = "download-row";
  downloadRow.append(createDownloadLink(item, isIntro));
  titleRow.append(downloadRow);
  content.append(top, player);

  if (isIntro) {
    card.append(content);
  } else {
    const date = document.createElement("time");
    date.className = "recording-date";
    if (recordedDate) {
      date.dateTime = recordedDate.toISOString().slice(0, 10);
      date.textContent = RECORDING_DATE_FORMATTER.format(recordedDate);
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
  return AUDIO_MIME_TYPES[extension] || "";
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
          ? RECORDING_MONTH_FORMATTER.format(date)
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

function createEmptyPhotoArtwork() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 640 360");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "An empty photo album illustration");
  svg.innerHTML = '<defs><linearGradient id="photo-sky" x2="0" y2="1"><stop stop-color="#6d4b58"/><stop offset="1" stop-color="#302a2b"/></linearGradient></defs><rect width="640" height="360" fill="url(#photo-sky)"/><circle cx="478" cy="88" r="35" fill="#d39baa" opacity=".8"/><path d="M0 270 150 155l105 90 115-135 270 205v45H0Z" fill="#49363d"/><path d="m0 300 180-100 110 75 115-65 235 130v20H0Z" fill="#302a2b"/><path d="M275 302h90v58h-90z" fill="#211d1e" opacity=".65"/><path d="m300 302 20-30 20 30" fill="none" stroke="#d39baa" stroke-width="5" opacity=".75"/>';
  return svg;
}

function getPhotoFile(entry) {
  return typeof entry === "string" ? entry : entry?.file || "";
}

function photoSortKey(entry) {
  return getAudioFilename(getPhotoFile(entry));
}

function createPhotoViewer() {
  let dialog = document.getElementById("photo-viewer");
  if (dialog) return dialog;

  dialog = document.createElement("dialog");
  dialog.id = "photo-viewer";
  dialog.className = "photo-viewer";
  dialog.setAttribute("aria-label", "Photo and video viewer");
  dialog.innerHTML = '<button class="photo-viewer-close" type="button" aria-label="Close viewer">×</button><button class="photo-viewer-nav photo-viewer-previous" type="button" aria-label="Previous photo">‹</button><div class="photo-viewer-content"></div><button class="photo-viewer-nav photo-viewer-next" type="button" aria-label="Next photo">›</button>';
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.closest(".photo-viewer-close")) dialog.close();
  });
  dialog.addEventListener("close", () => dialog.querySelector(".photo-viewer-content").replaceChildren());
  document.body.append(dialog);
  return dialog;
}

function openPhotoViewer(entries, startIndex) {
  const dialog = createPhotoViewer();
  const content = dialog.querySelector(".photo-viewer-content");
  const previous = dialog.querySelector(".photo-viewer-previous");
  const next = dialog.querySelector(".photo-viewer-next");
  let activeIndex = startIndex;
  const showMedia = (index) => {
    activeIndex = (index + entries.length) % entries.length;
    const entry = entries[activeIndex];
    const file = getPhotoFile(entry);
    const isVideo = /\.(?:mp4|mov)(?:[?#].*)?$/i.test(file);
    const altText = typeof entry === "object" && entry.alt ? entry.alt : getAudioFilename(file);
    const media = document.createElement(isVideo ? "video" : "img");
    media.src = file;
    if (isVideo) {
      media.controls = true;
      media.autoplay = true;
      media.playsInline = true;
    } else {
      media.alt = altText;
    }
    content.replaceChildren(media);
    dialog.setAttribute("aria-label", `${isVideo ? "Video" : "Photo"} ${activeIndex + 1} of ${entries.length}`);
    previous.hidden = entries.length < 2;
    next.hidden = entries.length < 2;
  };
  previous.onclick = () => showMedia(activeIndex - 1);
  next.onclick = () => showMedia(activeIndex + 1);
  dialog.onkeydown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showMedia(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showMedia(activeIndex + 1);
    }
  };
  let pointerStart = null;
  dialog.onpointerdown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStart = event.clientX;
  };
  dialog.onpointerup = (event) => {
    if (pointerStart === null) return;
    const distance = event.clientX - pointerStart;
    pointerStart = null;
    if (Math.abs(distance) > 48 && entries.length > 1) showMedia(activeIndex + (distance < 0 ? 1 : -1));
  };
  dialog.onpointercancel = () => { pointerStart = null; };
  showMedia(startIndex);
  dialog.showModal();
}

function createPhotoCarousel(monthKey, entries = []) {
  const section = document.createElement("section");
  section.className = "month-photos";
  section.setAttribute("aria-label", "Monthly photos and videos");

  const heading = document.createElement("div");
  heading.className = "month-photos-heading";
  const title = document.createElement("h3");
  title.textContent = "Little moments";
  heading.append(title);
  section.append(heading);

  const viewport = document.createElement("div");
  viewport.className = "photo-carousel";
  viewport.tabIndex = 0;
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", "Photo carousel. Use left and right arrow keys to browse.");

  const track = document.createElement("div");
  track.className = "photo-carousel-track";
  const normalizedEntries = [...entries].filter((entry) => getPhotoFile(entry)).sort((a, b) =>
    new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }).compare(photoSortKey(a), photoSortKey(b)));

  if (!normalizedEntries.length) {
    const empty = document.createElement("div");
    empty.className = "photo-empty-state";
    empty.append(createEmptyPhotoArtwork());
    const emptyCaption = document.createElement("div");
    emptyCaption.className = "photo-empty-caption";
    emptyCaption.textContent = "Your little moments will go here";
    empty.append(emptyCaption);
    track.append(empty);
    section.classList.add("is-empty");
    viewport.append(track);
    section.append(viewport);
    return section;
  }

  let activeIndex = 0;
  const slides = normalizedEntries.map((entry, index) => {
    const file = getPhotoFile(entry);
    const isVideo = /\.(?:mp4|mov)(?:[?#].*)?$/i.test(file);
    const captionText = typeof entry === "object" && entry.caption ? entry.caption : "";
    const altText = typeof entry === "object" && entry.alt ? entry.alt : getAudioFilename(file);
    const slide = document.createElement("article");
    slide.className = "photo-slide";
    const openButton = document.createElement("button");
    openButton.className = "photo-slide-open";
    openButton.type = "button";
    openButton.setAttribute("aria-label", `${isVideo ? "Play video" : "Enlarge photo"}: ${captionText || altText}`);
    if (isVideo) {
      const video = document.createElement("video");
      video.src = file;
      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;
      if (typeof entry === "object" && entry.poster) video.poster = entry.poster;
      video.setAttribute("aria-hidden", "true");
      openButton.append(video);
      const playMark = document.createElement("span");
      playMark.className = "photo-video-mark";
      playMark.setAttribute("aria-hidden", "true");
      playMark.textContent = "▶";
      openButton.append(playMark);
    } else {
      const image = document.createElement("img");
      image.src = file;
      image.alt = altText;
      image.loading = "lazy";
      openButton.append(image);
    }
    openButton.addEventListener("click", () => openPhotoViewer(normalizedEntries, index));
    slide.append(openButton);
    if (captionText) {
      const caption = document.createElement("p");
      caption.className = "photo-slide-caption";
      caption.textContent = captionText;
      slide.append(caption);
    }
    slide.dataset.slideIndex = String(index);
    track.append(slide);
    return slide;
  });

  const controls = document.createElement("div");
  controls.className = "photo-carousel-controls";
  const previous = createIconButton("photo-carousel-arrow", "Previous photo", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>');
  const status = document.createElement("span");
  status.className = "photo-carousel-status";
  status.setAttribute("aria-live", "polite");
  const next = createIconButton("photo-carousel-arrow", "Next photo", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>');

  const showSlide = (nextIndex) => {
    activeIndex = (nextIndex + slides.length) % slides.length;
    track.style.transform = `translateX(-${slides[activeIndex].offsetLeft}px)`;
    status.textContent = `${activeIndex + 1} of ${slides.length}`;
    slides.forEach((slide, index) => slide.setAttribute("aria-current", String(index === activeIndex)));
  };
  previous.addEventListener("click", () => showSlide(activeIndex - 1));
  next.addEventListener("click", () => showSlide(activeIndex + 1));
  viewport.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    showSlide(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
  });
  let pointerStart = null;
  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStart = event.clientX;
  });
  viewport.addEventListener("pointerup", (event) => {
    if (pointerStart === null) return;
    const distance = event.clientX - pointerStart;
    pointerStart = null;
    if (Math.abs(distance) > 40) showSlide(activeIndex + (distance < 0 ? 1 : -1));
  });
  viewport.addEventListener("pointercancel", () => { pointerStart = null; });

  controls.append(previous, status, next);
  viewport.append(track);
  section.append(viewport, controls);
  showSlide(0);
  return section;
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
        panelContent.append(createPhotoCarousel(group.key, photoManifest[group.key] || []), list);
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
