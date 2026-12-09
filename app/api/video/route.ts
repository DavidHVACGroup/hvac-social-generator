import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import ffmpegPath from "ffmpeg-static";

import { auth } from "@/auth";

export const runtime = "nodejs";
export const maxDuration = 60;
export const preferredRegion = "lhr1";

const MAX_INPUT_BYTES = 12 * 1024 * 1024;

function resolveFfmpegPath() {
  const candidates = [
    process.env.FFMPEG_PATH,
    ffmpegPath,
    "/opt/homebrew/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
    "/usr/bin/ffmpeg",
  ].filter((candidate): candidate is string => Boolean(candidate));

  const existing = candidates.find((candidate) => existsSync(candidate));
  if (existing) return existing;

  const onPath = spawnSync("which", ["ffmpeg"], { encoding: "utf8" });
  const discovered = onPath.status === 0 ? onPath.stdout.trim() : "";
  return discovered && existsSync(discovered) ? discovered : null;
}

function runFfmpeg(executablePath: string, inputPath: string, outputPath: string) {
  return new Promise<void>((resolve, reject) => {
    const process = spawn(executablePath, [
      "-hide_banner",
      "-loglevel", "error",
      "-y",
      "-i", inputPath,
      "-t", "10",
      "-vf", "scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p",
      "-an",
      "-c:v", "libx264",
      "-preset", "slow",
      "-crf", "15",
      "-maxrate", "8000k",
      "-bufsize", "16000k",
      "-movflags", "+faststart",
      "-f", "mp4",
      outputPath,
    ]);

    let errorOutput = "";
    process.stderr.on("data", (chunk: Buffer) => {
      errorOutput = `${errorOutput}${chunk.toString()}`.slice(-4000);
    });
    process.on("error", reject);
    process.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(errorOutput || `FFmpeg exited with code ${code}.`));
    });
  });
}

export async function POST(request: Request) {
  const session = await auth();
  const localPreview =
    process.env.NODE_ENV === "development" &&
    process.env.HVAC_LOCAL_PREVIEW === "true";

  if (!session?.user && !localPreview) {
    return new Response("Sign in is required to export a video.", { status: 401 });
  }

  const contentType = request.headers.get("content-type")?.split(";")[0].trim();
  const allowedTypes = new Set([
    "video/webm",
    "video/mp4",
    "video/quicktime",
    "video/x-m4v",
  ]);
  if (!contentType || !allowedTypes.has(contentType)) {
    return new Response("Upload a WebM or MP4 recording to convert.", { status: 415 });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_INPUT_BYTES) {
    return new Response("The recorded clip exceeded the 12 MB local limit. Try exporting again.", { status: 413 });
  }

  const input = Buffer.from(await request.arrayBuffer());
  if (!input.length || input.length > MAX_INPUT_BYTES) {
    return new Response("The recorded clip is empty or larger than 12 MB.", { status: 413 });
  }

  const extension = contentType === "video/webm" ? "webm" : "mp4";
  const workDirectory = await mkdtemp(path.join(tmpdir(), "hvac-video-"));
  const inputPath = path.join(workDirectory, `recording.${extension}`);
  const outputPath = path.join(workDirectory, "social-post.mp4");

  try {
    const executablePath = resolveFfmpegPath();
    if (!executablePath) {
      return new Response(
        "FFmpeg is not installed correctly. In Terminal, run npm rebuild ffmpeg-static, then restart the dev server.",
        { status: 503 },
      );
    }

    await writeFile(inputPath, input);
    await runFfmpeg(executablePath, inputPath, outputPath);
    const output = await readFile(outputPath);
    return new Response(new Uint8Array(output), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": 'attachment; filename="hvac-social-post.mp4"',
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("MP4 conversion failed:", error);
    return new Response(
      error instanceof Error ? error.message : "Could not convert this video to MP4.",
      { status: 500 },
    );
  } finally {
    await rm(workDirectory, { recursive: true, force: true });
  }
}
