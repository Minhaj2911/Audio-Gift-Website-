// Change this to your chosen password before publishing.
// This is a friendly entry screen, not real security: the password is visible in the site files.
const ARCHIVE_PASSWORD = "joyride";
const REMEMBER_KEY = "littleAudioArchiveUnlocked";

const gate = document.getElementById("gate");
const archive = document.getElementById("archive");
const form = document.getElementById("password-form");
const logoutButton = document.getElementById("logout-button");
const passwordInput = document.getElementById("password");
const passwordError = document.getElementById("password-error");
const recordingsContainer = document.getElementById("recordings");

function showArchive() {
  gate.classList.add("hidden");
  archive.classList.remove("hidden");
  loadRecordings();
}

function logout() {
  localStorage.removeItem(REMEMBER_KEY);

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
    localStorage.setItem(REMEMBER_KEY, "yes");
    passwordError.textContent = "";
    showArchive();
  } else {
    passwordError.textContent = "Hint: Cortis - 'Day to night, ride, we're on a _______";
    passwordInput.select();
  }
});

async function loadRecordings() {
  try {
    const response = await fetch("recordings.json");
    if (!response.ok) throw new Error("Could not load recordings list");
    const recordings = await response.json();
    recordingsContainer.replaceChildren();

    if (!recordings.length) {
      recordingsContainer.innerHTML = '<div class="empty">Your recordings will appear here soon.</div>';
      return;
    }

    recordings.forEach((item, index) => {
      const card = document.createElement("article");
      card.className = "recording";

      const top = document.createElement("div");
      top.className = "recording-top";
      const number = document.createElement("div");
      number.className = "number";
      number.textContent = String(index + 1).padStart(2, "0");
      const details = document.createElement("div");
      const title = document.createElement("h2");
      title.textContent = item.title || `Recording ${index + 1}`;
      details.append(title);
      if (item.description) {
        const description = document.createElement("p");
        description.textContent = item.description;
        details.append(description);
      }
      top.append(number, details);

      const player = document.createElement("audio");
      player.controls = true;
      player.preload = "metadata";
      player.src = item.file;

      const downloadRow = document.createElement("div");
      downloadRow.className = "download-row";
      const download = document.createElement("a");
      download.href = item.file;
      download.download = "";
      download.textContent = "Download recording ↓";
      downloadRow.append(download);

      card.append(top, player, downloadRow);
      recordingsContainer.append(card);
    });
  } catch (error) {
    recordingsContainer.innerHTML = '<div class="empty">The recordings list could not be loaded. Please check the site files.</div>';
  }
}

if (localStorage.getItem(REMEMBER_KEY) === "yes") {
  showArchive();
}
