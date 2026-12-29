import { createIconButton, getFileName } from "./archive-utils.js";

let emptyPhotoArtworkId = 0;

function createEmptyPhotoArtwork() {
  const gradientId = `photo-sky-${emptyPhotoArtworkId++}`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 640 360");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "An empty photo album illustration");
  svg.innerHTML = `<defs><linearGradient id="${gradientId}" x2="0" y2="1"><stop stop-color="#6d4b58"/><stop offset="1" stop-color="#302a2b"/></linearGradient></defs><rect width="640" height="360" fill="url(#${gradientId})"/><circle cx="478" cy="88" r="35" fill="#d39baa" opacity=".8"/><path d="M0 270 150 155l105 90 115-135 270 205v45H0Z" fill="#49363d"/><path d="m0 300 180-100 110 75 115-65 235 130v20H0Z" fill="#302a2b"/><path d="M275 302h90v58h-90z" fill="#211d1e" opacity=".65"/><path d="m300 302 20-30 20 30" fill="none" stroke="#d39baa" stroke-width="5" opacity=".75"/>`;
  return svg;
}

function getPhotoFile(entry) {
  return typeof entry === "string" ? entry : entry?.file || "";
}

function photoSortKey(entry) {
  return getFileName(getPhotoFile(entry));
}

function isVideoFile(filePath) {
  return /\.(?:mp4|mov)(?:[?#].*)?$/i.test(filePath || "");
}

function countPhotoMedia(entries = []) {
  const files = entries.map(getPhotoFile).filter(Boolean);
  const videos = files.filter(isVideoFile).length;
  return { photos: files.length - videos, videos };
}

function setMediaLoadingState(host, media, file, isVideo) {
  host.classList.remove("is-loading", "has-error");
  host.classList.add("is-loading");
  const retry = host.querySelector(".media-retry");
  if (retry) retry.hidden = true;
  const onLoaded = () => {
    host.classList.remove("is-loading", "has-error");
    if (retry) retry.hidden = true;
  };
  const onError = () => {
    host.classList.remove("is-loading");
    host.classList.add("has-error");
    if (retry) retry.hidden = false;
  };
  media.addEventListener(isVideo ? "loadeddata" : "load", onLoaded, { once: true });
  media.addEventListener("error", onError, { once: true });
  if (isVideo) {
    media.src = file;
    media.load();
  } else {
    media.removeAttribute("src");
    media.src = file;
  }
}

function addMediaRetry(host, media, file, isVideo) {
  const isCarouselButton = host.matches(".photo-slide-open");
  const retry = document.createElement(isCarouselButton ? "span" : "button");
  if (!isCarouselButton) retry.type = "button";
  retry.className = "media-retry";
  retry.textContent = "Couldn’t load · Tap to retry";
  if (isCarouselButton) retry.setAttribute("aria-hidden", "true");
  else retry.setAttribute("aria-label", "Couldn’t load media. Tap to retry.");
  retry.hidden = true;
  if (!isCarouselButton) retry.addEventListener("click", () => setMediaLoadingState(host, media, file, isVideo));
  host.append(retry);
}

function closePhotoViewer(dialog) {
  if (!dialog.open || dialog.classList.contains("is-closing")) return;
  dialog.classList.add("is-closing");
  const finishClose = (event) => {
    if (event && (event.target !== dialog || event.animationName !== "photo-viewer-exit")) return;
    dialog.removeEventListener("animationend", finishClose);
    window.clearTimeout(dialog.closeTimer);
    dialog.closeTimer = null;
    if (dialog.open) dialog.close();
  };
  dialog.addEventListener("animationend", finishClose);
  dialog.closeTimer = window.setTimeout(() => finishClose(), 260);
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
    const clickedViewerControl = event.target.closest(".photo-viewer-close, .photo-viewer-nav, .media-retry");
    const media = dialog.querySelector(".photo-viewer-content img, .photo-viewer-content video");
    const clickedOutsideMedia = dialog.querySelector(".photo-viewer-content")?.contains(event.target) && !media?.contains(event.target);
    if (event.target === dialog || event.target.closest(".photo-viewer-close") || (clickedOutsideMedia && !clickedViewerControl)) closePhotoViewer(dialog);
  });
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closePhotoViewer(dialog);
  });
  dialog.addEventListener("close", () => {
    dialog.classList.remove("is-closing");
    window.clearTimeout(dialog.closeTimer);
    dialog.closeTimer = null;
    dialog.querySelector(".photo-viewer-content").replaceChildren();
    document.documentElement.classList.remove("photo-viewer-open");
    document.body.classList.remove("photo-viewer-open");
  });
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
    const isVideo = isVideoFile(file);
    const altText = typeof entry === "object" && entry.alt ? entry.alt : getFileName(file);
    const media = document.createElement(isVideo ? "video" : "img");
    if (isVideo) {
      media.controls = true;
      media.autoplay = true;
      media.playsInline = true;
    } else {
      media.alt = altText;
    }
    content.replaceChildren(media);
    addMediaRetry(content, media, file, isVideo);
    setMediaLoadingState(content, media, file, isVideo);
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
  document.documentElement.classList.add("photo-viewer-open");
  document.body.classList.add("photo-viewer-open");
  dialog.showModal();
}

function createPhotoCarousel(entries = []) {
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
    const isVideo = isVideoFile(file);
    const captionText = typeof entry === "object" && entry.caption ? entry.caption : "";
    const altText = typeof entry === "object" && entry.alt ? entry.alt : getFileName(file);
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
      addMediaRetry(openButton, video, file, true);
      setMediaLoadingState(openButton, video, file, true);
      const playMark = document.createElement("span");
      playMark.className = "photo-video-mark";
      playMark.setAttribute("aria-hidden", "true");
      playMark.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12l10-6z"/></svg>';
      openButton.append(playMark);
    } else {
      const image = document.createElement("img");
      image.alt = altText;
      image.loading = "lazy";
      openButton.append(image);
      addMediaRetry(openButton, image, file, false);
      setMediaLoadingState(openButton, image, file, false);
    }
    openButton.addEventListener("click", () => {
      if (openButton.classList.contains("has-error")) setMediaLoadingState(openButton, openButton.querySelector("img, video"), file, isVideo);
      else openPhotoViewer(normalizedEntries, index);
    });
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

export { countPhotoMedia, createPhotoCarousel };
