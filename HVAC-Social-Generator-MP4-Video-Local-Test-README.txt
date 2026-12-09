LOCAL VIDEO TEST UPDATE

1. Download and extract this ZIP into ~/hvac-social-generator.
2. In Terminal, run:

   cd ~/hvac-social-generator
   npm install ffmpeg-static
   npm rebuild ffmpeg-static
   rm -rf .next
   npm run dev

3. Choose a video in the video background upload control. Video backgrounds work on Job Post and General Post Type 1 and Type 2. The existing Download PNG action remains available; Download MP4 creates a 10-second, square H.264 MP4.

Preset video library support is included in the interface and data/video-backgrounds.ts. There are currently no supplied preset clips, so use Upload video background for this local test. When approved clips are ready, add them under public/assets/videos and register them in data/video-backgrounds.ts.

Encoding notes: the browser records the composed graphic for 10 seconds, then /api/video uses FFmpeg to make the same 1080x1080 H.264 MP4 regardless of whether the browser's temporary recording was WebM or MP4. Target settings are 8 fps and a capped bitrate to keep short clips compact. The temporary recording is capped at 4 MB; temporary conversion files are removed after each export.

If the export reports that the FFmpeg binary is missing, run `npm rebuild ffmpeg-static` and restart the dev server. On macOS, the route also checks the standard Homebrew FFmpeg paths and the system PATH.

This local update does not include a video library asset. Before deploying, verify the Vercel build packages the ffmpeg-static binary and test exports in the browsers/devices the team uses. The conversion route requires a Node.js function with FFmpeg available. Browser recording still requires MediaRecorder and canvas capture support.
