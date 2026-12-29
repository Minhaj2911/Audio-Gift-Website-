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

function formatAudioTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function formatCount(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function createIconButton(className, label, iconMarkup) {
  const button = document.createElement("button");
  button.className = className;
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.innerHTML = iconMarkup;
  return button;
}

function getFilePath(filePath) {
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

function getFileName(filePath) {
  return getFilePath(filePath).split("/").pop() || "voice-note.mp3";
}

function getAudioMimeType(filePath) {
  const extension = getFileName(filePath).split(".").pop().toLowerCase();
  return AUDIO_MIME_TYPES[extension] || "";
}

function getRecordingDate(filePath) {
  const match = getFilePath(filePath).match(/(?:^|\/)(\d{4})[-_/]?(\d{2})[-_/]?(\d{2})(?=[^0-9]|$)/);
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

function createEmptyMessage(message) {
  const empty = document.createElement("div");
  empty.className = "empty";
  empty.textContent = message;
  return empty;
}

export { createEmptyMessage, createIconButton, formatAudioTime, formatCount, getAudioMimeType, getFileName, getRecordingDate, groupRecordingsByMonth, RECORDING_DATE_FORMATTER };
