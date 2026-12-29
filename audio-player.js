import { createIconButton, formatAudioTime, getAudioMimeType, getFileName, RECORDING_DATE_FORMATTER } from "./archive-utils.js";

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
  const filename = getFileName(item.file);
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

export { createRecordingCard };
