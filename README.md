# A Little Audio Archive

A simple, mobile-friendly audio collection designed for free GitHub Pages hosting.

## 1. Personalise the password

Open `app.js` and change:

```js
const ARCHIVE_PASSWORD = "change-this-password";
```

Choose your own password. The site remembers a successful entry in that browser using local storage. If someone clears their browser data or uses another browser/device, they will need to enter it again.

**Important:** This is a friendly password screen, not real security. The password is included in the website code and the audio files are publicly accessible to anyone with their direct links. Do not use it for private or confidential recordings.

## 2. Add your audio files

Put your MP3 or M4A files in the `audio` folder. For example:

- `audio/2026-12-10.m4a`
- `audio/2026-12-11.m4a`

To add the welcome message that appears above the archive, place it at `audio/intro.m4a` (or `.mp3`) and set the `intro` entry in `recordings.json`. Then list the other voice notes under `recordings`. Example:

```json
{
  "intro": {
    "title": "A note before you listen",
    "description": "A little introduction before the voice notes.",
    "file": "audio/intro.m4a"
  },
  "recordings": [
    {
      "title": "A title for the first recording",
      "description": "A short optional note.",
      "file": "audio/recording-01.mp3"
    }
  ]
}
```

The filenames in `recordings.json` must match the files in the `audio` folder exactly, including the extension. The player recognizes MP3, M4A, MP4 audio, WAV, OGG/OGA, and WebM audio. Playback still depends on the phone or browser supporting the codec inside each file; AAC in M4A is widely supported. The **Download all voice notes** button bundles the intro and recordings into one ZIP file; each audio file keeps its original filename and extension inside the ZIP.

Voice note filenames that begin with a date, such as `2026-12-10.m4a`, are grouped under a collapsible month and year heading with a voice-note count and sorted by date. Names in `YYYY-MM-DD`, `YYYY_MM_DD`, `YYYYMMDD`, or `YYYY/MM/DD` form are recognized. Recordings without a date go under **Other recordings**.

## 3. Add photos and videos

Put each month’s media in its matching `photos/YYYY-MM` folder, then add its relative file paths to the matching month key in `photos.json`. The carousel sorts filenames naturally, so use `1.jpg`, `2.jpg`, `10.jpg` to control the order. Use an object when you want a caption, alt text, or a video poster:

```json
{
  "2026-12": [
    "photos/2026-12/1.jpg",
    { "file": "photos/2026-12/2.mp4", "caption": "A little memory", "poster": "photos/2026-12/2.jpg" }
  ]
}
```

Images are shown in the carousel. MP4 and MOV files open as videos. Empty month lists show the archive’s placeholder artwork.

## 4. Preview on your computer

Open PowerShell in the project folder and run:

```powershell
node tools/preview-server.js
```

Then open <http://localhost:8000/> in your browser. Keep the PowerShell window open while previewing; press **Ctrl+C** there to stop the server. Use a local server instead of opening `index.html` directly so the recordings manifest and audio files load correctly.

## 5. Publish with GitHub Pages

Push the project files to your GitHub repository using your usual branch workflow. For a first-time Pages setup, open **Settings → Pages**, choose **Deploy from a branch**, and select the branch and folder that contain `index.html` (usually `main` and `/(root)`). GitHub will show the published address in that Pages section after deployment completes.

## 6. Make the QR code

Once the website is published, copy its full `https://...github.io/...` address. Use that address to create your QR code. Test it on your phone before sharing it.

## Notes

- This is a static website: no server, paid hosting, Cloudflare account, or visitor account is needed.
- GitHub Pages is best suited to modest-sized sites. Check the combined size of your audio files before uploading; GitHub Pages has a 1 GB published-site limit and a recommended 1 GB repository limit.
- Keep the folder structure intact when uploading.
