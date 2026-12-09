"use client";

import { useEffect, useId, useRef, useState } from "react";
import html2canvas from "html2canvas-pro";
import { signOut, useSession } from "next-auth/react";

import { backgrounds } from "@/data/backgrounds";
import { brands } from "@/data/brands";
import { consultants } from "@/data/consultants";
import { videoBackgrounds } from "@/data/video-backgrounds";

type GeneratedData = {
  job_title: string;
  locations: string[];
  salary_display: string;
  bullets: string[];
};

type PostType = "job" | "general";
type GeneralLayout = "photo-top" | "photo-right";
type DropdownOption = { value: string; label: string };

// Temporarily hide video backgrounds and MP4 export while keeping the
// implementation available to re-enable when the production limit is resolved.
const VIDEO_FEATURE_ENABLED = false;

type DropdownProps = {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
};

function Dropdown({ value, options, onChange, ariaLabel }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  return (
    <div className={`custom-dropdown${open ? " is-open" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="custom-dropdown-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
      >
        <span>{selectedOption?.label ?? value}</span>
        <span className="custom-dropdown-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="custom-dropdown-menu" id={menuId} role="listbox" aria-label={ariaLabel}>
          {options.map((option) => (
            <button
              type="button"
              className={`custom-dropdown-option${option.value === value ? " is-selected" : ""}`}
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderEmphasizedHeading(text: string, phrases: string) {
  const emphasized = phrases
    .split(",")
    .map((phrase) => phrase.trim())
    .filter(Boolean);

  if (!emphasized.length) return text;

  const emphasizedSet = new Set(emphasized.map((phrase) => phrase.toLowerCase()));
  const pattern = new RegExp(
    `(?<![A-Za-z0-9])(${emphasized.map(escapeRegExp).join("|")})(?![A-Za-z0-9])`,
    "gi",
  );

  return text.split(pattern).map((part, index) =>
    emphasizedSet.has(part.toLowerCase()) ? (
      <span
        className="general-heading-emphasis"
        key={`${part}-${index}`}
        style={{
          display: "inline-block",
          paddingBottom: "4px",
          fontWeight: 800,
          fontStyle: "italic",
          backgroundImage: "linear-gradient(90deg, #ed1c24, #00aeef)",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "left bottom",
          backgroundSize: "100% 6px",
        }}
      >
        {part}
      </span>
    ) : (
      part
    ),
  );
}

const defaultData: GeneratedData = {
  job_title: "Solar / PV Electrician",
  locations: ["Scotland"],
  salary_display: "£50,000 basic",
  bullets: [
    "30 Days Holiday + Bank Holidays",
    "Private Healthcare",
    "Solar / PV Installations",
    "Permanent, Full-Time Role",
  ],
};

export default function Home() {
  const graphicRef = useRef<HTMLDivElement>(null);
  const previewFrameRef = useRef<HTMLDivElement>(null);
  const { data: session, status } = useSession();

  const [jd, setJd] = useState("");
  const [data, setData] = useState<GeneratedData>(defaultData);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportingVideo, setExportingVideo] = useState(false);
  const [mobilePreviewScale, setMobilePreviewScale] = useState<number | null>(null);
  const [postType, setPostType] = useState<PostType>("job");
  const [generalLayout, setGeneralLayout] = useState<GeneralLayout>("photo-top");
  const [generalHeading, setGeneralHeading] = useState("Build long-term engineering teams");
  const [generalEmphasis, setGeneralEmphasis] = useState("Long-term");
  const [generalParagraph, setGeneralParagraph] = useState(
    "We don’t just fill vacancies. We secure high-performing engineers, managers and technical specialists who stay.",
  );
  const [jobTitleLineCount, setJobTitleLineCount] = useState(0);
  const [wrappedBulletIndices, setWrappedBulletIndices] = useState<number[]>([]);

  const [selectedBrandId, setSelectedBrandId] = useState("hvac");
  const [postLabel, setPostLabel] = useState(brands[0].hotJobsLabel);
  const [selectedConsultantId, setSelectedConsultantId] =
    useState("rob-phillips");
  const [selectedBackgroundId, setSelectedBackgroundId] =
    useState("scotland");

  const [region, setRegion] = useState("Scotland");
  const [uploadedBackground, setUploadedBackground] = useState<string | null>(
    null,
  );
  const [uploadedVideo, setUploadedVideo] = useState<string | null>(null);
  const [selectedVideoBackgroundId, setSelectedVideoBackgroundId] = useState("");

  useEffect(() => {
    const frame = previewFrameRef.current;
    if (!frame) return;

    const updateScale = () => {
      // The layout stacks into a single column up to 1500px, so keep the
      // preview fit-to-width active throughout that responsive layout.
      if (window.innerWidth > 1500) {
        setMobilePreviewScale(null);
        return;
      }

      const styles = window.getComputedStyle(frame);
      const horizontalPadding =
        parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
      const horizontalBorders =
        parseFloat(styles.borderLeftWidth) + parseFloat(styles.borderRightWidth);
      const availableWidth = Math.max(
        0,
        frame.getBoundingClientRect().width - horizontalPadding - horizontalBorders,
      );
      setMobilePreviewScale(Math.min(1, availableWidth / 1080));
    };

    const observer = new ResizeObserver(updateScale);
    observer.observe(frame);
    window.addEventListener("resize", updateScale);
    updateScale();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, []);

  useEffect(() => {
    if (postType !== "job") {
      setJobTitleLineCount(0);
      setWrappedBulletIndices([]);
      return;
    }

    let cancelled = false;
    let frameId = 0;

    const measurePreviewText = () => {
      if (cancelled || !graphicRef.current) return;
      const card = graphicRef.current;
      const lineTops = (element: Element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return Array.from(range.getClientRects())
          .filter((rect) => rect.width > 0 && rect.height > 0)
          .map((rect) => Math.round(rect.top * 10) / 10);
      };

      const titleTops = new Set(
        Array.from(card.querySelectorAll(".job-title .title-line"))
          .flatMap(lineTops),
      );
      setJobTitleLineCount(titleTops.size);

      const wrapped = Array.from(card.querySelectorAll<HTMLElement>(".bullet-item"))
        .filter((item) => {
          const paragraph = item.querySelector("p");
          return paragraph ? new Set(lineTops(paragraph)).size > 1 : false;
        })
        .map((item) => Number(item.dataset.bulletIndex))
        .filter(Number.isFinite);
      setWrappedBulletIndices(wrapped);
    };

    const scheduleMeasurement = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(measurePreviewText);
    };

    void document.fonts.ready.then(scheduleMeasurement);
    scheduleMeasurement();
    const observer = new ResizeObserver(scheduleMeasurement);
    if (graphicRef.current) observer.observe(graphicRef.current);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [postType, data.job_title, data.bullets]);

  const selectedBrand =
    brands.find((brand) => brand.id === selectedBrandId) ?? brands[0];

  const selectedConsultant =
    consultants.find(
      (consultant) => consultant.id === selectedConsultantId,
    ) ?? consultants[0];

  const selectedBackground =
    backgrounds.find(
      (background) => background.id === selectedBackgroundId,
    ) ?? backgrounds[0];

  const backgroundImage =
    uploadedBackground || selectedBackground.image;
  const selectedVideoBackground = videoBackgrounds.find(
    (video) => video.id === selectedVideoBackgroundId,
  );
  const activeVideo = VIDEO_FEATURE_ENABLED
    ? uploadedVideo || selectedVideoBackground?.src || null
    : null;

  useEffect(() => () => {
    if (uploadedBackground) URL.revokeObjectURL(uploadedBackground);
    if (uploadedVideo) URL.revokeObjectURL(uploadedVideo);
  }, [uploadedBackground, uploadedVideo]);

  const signedInEmail = session?.user?.email?.toLowerCase() ?? "";
  const accountProfile = consultants.find(
    (consultant) => consultant.id === session?.user?.consultantId,
  );

  useEffect(() => {
    if (status === "authenticated" && accountProfile) {
      setSelectedConsultantId(accountProfile.id);

      const brand = brands.find((item) => item.id === accountProfile.brandId);
      if (brand) {
        setSelectedBrandId(brand.id);
        setPostLabel(brand.hotJobsLabel);
      }
    }
  }, [accountProfile?.id, status]);

  const handleGenerate = async () => {
    if (!jd.trim()) return;

    setLoading(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ jd }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Generate request failed");
      }

      const json = await res.json();

      setData({
        job_title: json.job_title || "Job Title",
        locations: json.locations?.length
          ? json.locations
          : ["Location TBC"],
        salary_display:
          json.salary_display || "Salary available on application",
        bullets: json.bullets?.slice(0, 4) || [],
      });

      if (json.locations?.[0]) {
        setRegion(json.locations[0]);
      }
    } catch (error) {
      console.error("Generate failed:", error);
      alert("Something went wrong generating the post.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackgroundChange = (backgroundId: string) => {
    const chosenBackground = backgrounds.find(
      (background) => background.id === backgroundId,
    );

    setSelectedBackgroundId(backgroundId);
    setUploadedBackground(null);
    setUploadedVideo(null);
    setSelectedVideoBackgroundId("");

    if (chosenBackground) {
      setRegion(chosenBackground.region);
    }
  };

  const handleBackgroundUpload = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setUploadedBackground(objectUrl);
    setUploadedVideo(null);
    setSelectedVideoBackgroundId("");
  };

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setUploadedVideo(objectUrl);
    setSelectedVideoBackgroundId("");
    setUploadedBackground(null);
  };

  const updateBullet = (index: number, value: string) => {
    const updatedBullets = [...data.bullets];
    updatedBullets[index] = value;

    setData({
      ...data,
      bullets: updatedBullets,
    });
  };

  const addBullet = () => {
    if (data.bullets.length >= 4) return;

    setData({
      ...data,
      bullets: [...data.bullets, ""],
    });
  };

  const removeBullet = (index: number) => {
    setData({
      ...data,
      bullets: data.bullets.filter((_, bulletIndex) => bulletIndex !== index),
    });
  };

  const captureLayer = async (visibleSelectors?: string[]) => {
    if (!graphicRef.current) throw new Error("Graphic preview is unavailable.");

    await document.fonts.ready;
    await Promise.all(
      Array.from(graphicRef.current.querySelectorAll("img")).map(async (image) => {
        if (!image.complete) {
          await new Promise<void>((resolve, reject) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => reject(new Error(`Image failed to load: ${image.src}`)), { once: true });
          });
        }
        if (typeof image.decode === "function") await image.decode();
      }),
    );

    return html2canvas(graphicRef.current, {
      width: 1080,
      height: 1080,
      scale: 1,
      backgroundColor: visibleSelectors ? null : "#00384f",
      useCORS: true,
      allowTaint: false,
      imageTimeout: 20000,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      onclone: (clonedDocument) => {
        let formatDetection = clonedDocument.querySelector<HTMLMetaElement>(
          'meta[name="format-detection"]',
        );
        if (!formatDetection) {
          formatDetection = clonedDocument.createElement("meta");
          formatDetection.name = "format-detection";
          clonedDocument.head.appendChild(formatDetection);
        }
        formatDetection.content = "telephone=no,email=no";

        const scaleWrapper = clonedDocument.querySelector<HTMLElement>(".preview-card-scale");
        const transformWrapper = clonedDocument.querySelector<HTMLElement>(".preview-card-transform");
        const clonedCard = clonedDocument.querySelector<HTMLElement>(".social-card");

        if (scaleWrapper) {
          scaleWrapper.style.width = "1080px";
          scaleWrapper.style.height = "1080px";
          scaleWrapper.style.flexBasis = "1080px";
          scaleWrapper.style.maxWidth = "none";
        }
        if (transformWrapper) {
          transformWrapper.style.width = "1080px";
          transformWrapper.style.height = "1080px";
          transformWrapper.style.transform = "none";
        }
        if (clonedCard) {
          clonedCard.style.width = "1080px";
          clonedCard.style.height = "1080px";
          clonedCard.style.flex = "0 0 1080px";
          clonedCard.style.transform = "none";

          if (visibleSelectors) {
            clonedCard.style.background = "transparent";
            clonedCard.querySelectorAll<HTMLElement>("*").forEach((element) => {
              element.style.visibility = "hidden";
            });
            visibleSelectors.forEach((selector) => {
              clonedCard.querySelectorAll<HTMLElement>(selector).forEach((element) => {
                element.style.visibility = "visible";
                element.querySelectorAll<HTMLElement>("*").forEach((child) => {
                  child.style.visibility = "visible";
                });
              });
            });
          }
        }
      },
    });
  };

  const captureVideoLayers = async (video: HTMLVideoElement) => {
    const isGeneralPost = postType === "general";
    const background = await captureLayer([".social-background"]);
    const overlay = isGeneralPost
      ? await captureLayer([".general-template-overlay"])
      : null;
    const foreground = await captureLayer(
      isGeneralPost ? [".general-copy"] : [".card-content", ".card-footer"],
    );
    return { background, overlay, foreground, video };
  };

  const drawVideoRegion = (
    context: CanvasRenderingContext2D,
    video: HTMLVideoElement,
  ) => {
    const card = graphicRef.current;
    if (!card || !video.videoWidth || !video.videoHeight) return;

    // Use rendered bounds relative to the 1080px card. offsetWidth/offsetLeft
    // are unreliable for replaced elements such as <video> and when the preview
    // is scaled to fit its panel.
    const cardBounds = card.getBoundingClientRect();
    const videoBounds = video.getBoundingClientRect();
    if (!cardBounds.width || !cardBounds.height || !videoBounds.width || !videoBounds.height) return;
    const scaleX = 1080 / cardBounds.width;
    const scaleY = 1080 / cardBounds.height;
    const left = (videoBounds.left - cardBounds.left) * scaleX;
    const top = (videoBounds.top - cardBounds.top) * scaleY;
    const width = videoBounds.width * scaleX;
    const height = videoBounds.height * scaleY;

    context.save();
    const clipPath = window.getComputedStyle(video).clipPath;
    const polygon = clipPath.match(/^polygon\((.*)\)$/);
    if (polygon) {
      const points = polygon[1].split(",").map((point) => point.trim().split(/\s+/));
      context.beginPath();
      points.forEach(([xValue, yValue], index) => {
        const pointX = xValue.endsWith("%")
          ? (parseFloat(xValue) / 100) * width
          : parseFloat(xValue);
        const pointY = yValue.endsWith("%")
          ? (parseFloat(yValue) / 100) * height
          : parseFloat(yValue);
        if (index === 0) context.moveTo(left + pointX, top + pointY);
        else context.lineTo(left + pointX, top + pointY);
      });
      context.closePath();
      context.clip();
    } else {
      context.beginPath();
      context.rect(left, top, width, height);
      context.clip();
    }

    const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;
    const objectPosition = window.getComputedStyle(video).objectPosition.split(" ");
    const getPosition = (value: string | undefined) => {
      if (!value || value === "center") return 0.5;
      if (value === "left" || value === "top") return 0;
      if (value === "right" || value === "bottom") return 1;
      const parsed = parseFloat(value);
      return Number.isFinite(parsed) ? parsed / 100 : 0.5;
    };
    const positionX = getPosition(objectPosition[0]);
    const positionY = getPosition(objectPosition[1]);
    const sourceX = Math.max(0, (video.videoWidth - sourceWidth) * positionX);
    const sourceY = Math.max(0, (video.videoHeight - sourceHeight) * positionY);

    context.drawImage(
      video,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      left,
      top,
      width,
      height,
    );
    context.restore();
  };

  const drawVideoComposite = (
    context: CanvasRenderingContext2D,
    layers: Awaited<ReturnType<typeof captureVideoLayers>>,
  ) => {
    context.clearRect(0, 0, 1080, 1080);
    context.drawImage(layers.background, 0, 0, 1080, 1080);
    drawVideoRegion(context, layers.video);
    if (layers.overlay) context.drawImage(layers.overlay, 0, 0, 1080, 1080);
    context.drawImage(layers.foreground, 0, 0, 1080, 1080);
  };

  const captureGraphicFrame = async () => {
    if (!graphicRef.current) throw new Error("Graphic preview is unavailable.");
    const video = graphicRef.current.querySelector("video");
    if (!video) return captureLayer();

    if (video.readyState < 2) {
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error("Video is not ready to export.")), 10000);
        video.addEventListener("loadeddata", () => {
          window.clearTimeout(timeout);
          resolve();
        }, { once: true });
        video.addEventListener("error", () => {
          window.clearTimeout(timeout);
          reject(new Error("The uploaded video could not be read."));
        }, { once: true });
      });
    }
    const layers = await captureVideoLayers(video);
    const composite = document.createElement("canvas");
    composite.width = 1080;
    composite.height = 1080;
    const context = composite.getContext("2d");
    if (!context) throw new Error("The browser could not prepare the export canvas.");
    drawVideoComposite(context, layers);
    return composite;
  };

  const getExportName = () => {
    const exportName = postType === "job" ? data.job_title : generalHeading;
    return exportName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "hvac-social-post";
  };

  const downloadGraphic = async () => {
    if (!graphicRef.current) return;
    setExporting(true);

    try {
      const canvas = await captureGraphicFrame();
      const link = document.createElement("a");
      link.download = `${getExportName()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (error) {
      console.error("PNG export failed:", error);
      alert("The graphic could not be downloaded.");
    } finally {
      setExporting(false);
    }
  };

  const downloadVideo = async () => {
    if (!graphicRef.current || !activeVideo) return;

    const sourceVideo = graphicRef.current.querySelector("video");
    if (!sourceVideo) {
      alert("The selected video is not visible in the preview yet.");
      return;
    }
    if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") {
      alert("Video capture is not supported by this browser. Try an up-to-date Safari, Chrome, or Edge browser.");
      return;
    }

    setExportingVideo(true);
    let recorder: MediaRecorder | null = null;
    let stream: MediaStream | null = null;
    let stopTimer: number | undefined;

    try {
      await sourceVideo.play();
      await new Promise((resolve) => window.setTimeout(resolve, 120));
      const layers = await captureVideoLayers(sourceVideo);
      const outputCanvas = document.createElement("canvas");
      outputCanvas.width = 1080;
      outputCanvas.height = 1080;
      const context = outputCanvas.getContext("2d");
      if (!context) throw new Error("The browser could not prepare the video canvas.");

      drawVideoComposite(context, layers);
      stream = outputCanvas.captureStream(30);
      const mimeType = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4",
      ].find((candidate) => MediaRecorder.isTypeSupported(candidate));
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_500_000 })
        : new MediaRecorder(stream, { videoBitsPerSecond: 6_500_000 });

      const chunks: BlobPart[] = [];
      const recordingFinished = new Promise<void>((resolve, reject) => {
        recorder!.addEventListener("dataavailable", (event) => {
          if (event.data.size) chunks.push(event.data);
        });
        recorder!.addEventListener("stop", () => resolve(), { once: true });
        recorder!.addEventListener("error", () => reject(new Error("The browser could not capture the video.")), { once: true });
      });

      recorder.start(250);
      stopTimer = window.setTimeout(() => {
        if (recorder?.state === "recording") recorder.stop();
      }, 10_000);

      while (recorder.state === "recording") {
        await new Promise((resolve) => window.setTimeout(resolve, 33));
        if (recorder.state !== "recording") break;
        drawVideoComposite(context, layers);
      }
      if (stopTimer !== undefined) window.clearTimeout(stopTimer);
      await recordingFinished;

      const recordedType = recorder.mimeType || mimeType || "video/webm";
      const inputBlob = new Blob(chunks, { type: recordedType });
      if (inputBlob.size > 12 * 1024 * 1024) {
        throw new Error("The recorded clip is larger than the 12 MB local conversion limit. Please try again.");
      }

      const response = await fetch("/api/video", {
        method: "POST",
        headers: { "Content-Type": recordedType },
        body: inputBlob,
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "MP4 conversion failed.");
      }

      const mp4 = await response.blob();
      const url = URL.createObjectURL(mp4);
      const link = document.createElement("a");
      link.download = `${getExportName()}.mp4`;
      link.href = url;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (error) {
      console.error("MP4 export failed:", error);
      alert(error instanceof Error ? error.message : "The MP4 could not be downloaded.");
    } finally {
      if (stopTimer !== undefined) window.clearTimeout(stopTimer);
      if (recorder?.state === "recording") recorder.stop();
      stream?.getTracks().forEach((track) => track.stop());
      setExportingVideo(false);
    }
  };

  const downloadPost = () => {
    if (activeVideo) {
      void downloadVideo();
    } else {
      void downloadGraphic();
    }
  };

  return (
    <main className="generator-page">
      <section className="controls-panel">
        <h1>HVAC Social Generator</h1>

        <section className="account-profile" aria-label="Your profile">
          <div className="account-profile-main">
            {accountProfile?.image || session?.user?.image ? (
              <img
                className="account-profile-photo"
                src={accountProfile?.image || session?.user?.image || ""}
                alt=""
              />
            ) : (
              <div className="account-profile-initials" aria-hidden="true">
                {(session?.user?.name || signedInEmail)
                  .split(/[\s@.]+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join("")}
              </div>
            )}
            <div className="account-profile-copy">
              <span className="account-profile-kicker">Signed in</span>
              <strong>{session?.user?.name || signedInEmail}</strong>
              <span>{accountProfile ? "Consultant profile" : "Marketing admin"}</span>
            </div>
            <button
              type="button"
              className="sign-out-button"
              onClick={() => signOut({ redirectTo: "/login" })}
            >
              Sign out
            </button>
          </div>
          {accountProfile && (
            <div className="account-profile-details">
              <span>{accountProfile.email}</span>
              <span>{accountProfile.phone}</span>
            </div>
          )}
        </section>

        <label className="post-type-field">
          Post type
          <Dropdown
            value={postType}
            ariaLabel="Post type"
            onChange={(value) => setPostType(value as PostType)}
            options={[
              { value: "job", label: "Job Post" },
              { value: "general", label: "General Post" },
            ]}
          />
        </label>

        {postType === "general" && (
          <label className="general-type-field">
            Type
            <Dropdown
              value={generalLayout}
              ariaLabel="General post type"
              onChange={(value) => setGeneralLayout(value as GeneralLayout)}
              options={[
                { value: "photo-top", label: "Type 1" },
                { value: "photo-right", label: "Type 2" },
              ]}
            />
          </label>
        )}

        <div className="editor-grid">
          <label>
            Brand
            <Dropdown
              value={selectedBrandId}
              ariaLabel="Brand"
              onChange={(brandId) => {
                const brand = brands.find((item) => item.id === brandId);
                setSelectedBrandId(brandId);
                setPostLabel(brand?.hotJobsLabel ?? "HOT JOBS");
              }}
              options={brands.map((brand) => ({ value: brand.id, label: brand.name }))}
            />
          </label>

          {postType === "job" && (
            <label>
              Consultant
              <Dropdown
                value={selectedConsultantId}
                ariaLabel="Consultant"
                onChange={(consultantId) => {
                  const consultant = consultants.find((item) => item.id === consultantId);
                  setSelectedConsultantId(consultantId);

                  if (consultant) {
                    const brand = brands.find((item) => item.id === consultant.brandId);
                    if (brand) {
                      setSelectedBrandId(brand.id);
                      setPostLabel(brand.hotJobsLabel);
                    }
                  }
                }}
                options={consultants.map((consultant) => ({ value: consultant.id, label: consultant.name }))}
              />
            </label>
          )}

          <label>
            Background
            <Dropdown
              value={selectedBackgroundId}
              ariaLabel="Background"
              onChange={handleBackgroundChange}
              options={backgrounds.map((background) => ({ value: background.id, label: background.name }))}
            />
          </label>

          <label>
            Upload custom background
            <input
              type="file"
              accept="image/*"
              onChange={handleBackgroundUpload}
            />
          </label>

          {VIDEO_FEATURE_ENABLED && (
            <>
              <label>
                Video background library
                <Dropdown
                  value={selectedVideoBackgroundId}
                  ariaLabel="Video background library"
                  onChange={(videoId) => {
                    setSelectedVideoBackgroundId(videoId);
                    setUploadedVideo(null);
                    setUploadedBackground(null);
                  }}
                  options={[
                    { value: "", label: videoBackgrounds.length ? "Choose a video" : "No preset videos added yet" },
                    ...videoBackgrounds.map((video) => ({ value: video.id, label: video.name })),
                  ]}
                />
                <small className="video-export-note">Approved library clips can be added to the video list.</small>
              </label>

              <label>
                Upload video background
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  onChange={handleVideoUpload}
                />
                {activeVideo && <small className="video-export-note">The preview loops. Export creates a 10-second MP4.</small>}
              </label>
            </>
          )}
        </div>

        {postType === "job" ? (
          <>
            <label>Paste Job Description</label>
            <textarea
              value={jd}
              onChange={(event) => setJd(event.target.value)}
              placeholder="Paste the full job description here..."
            />

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="generate-button"
            >
              {loading ? "Generating..." : "Generate Post"}
            </button>

            <div className="editor-grid details-grid">
          <label>
            Post label
            <input
              value={postLabel}
              onChange={(event) => setPostLabel(event.target.value)}
              placeholder="HOT JOBS"
            />
          </label>

          <label>
            Region heading
            <input
              value={region}
              onChange={(event) => setRegion(event.target.value)}
            />
          </label>

          <label>
            Job title
            <input
              value={data.job_title}
              onChange={(event) =>
                setData({
                  ...data,
                  job_title: event.target.value,
                })
              }
            />
            {jobTitleLineCount > 2 && (
              <span className="field-hint field-hint-warning">
                This title wraps to {jobTitleLineCount} lines in the graphic. Consider shortening it, for example: “Static Air Conditioning Engineer” → “Static AC Engineer”.
              </span>
            )}
          </label>

          <label>
            Location
            <input
              value={data.locations.join(", ")}
              onChange={(event) =>
                setData({
                  ...data,
                  locations: event.target.value
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>

          <label>
            Salary
            <input
              value={data.salary_display}
              onChange={(event) =>
                setData({
                  ...data,
                  salary_display: event.target.value,
                })
              }
            />
          </label>
            </div>

            <div className="bullet-editor">
          <div className="bullet-editor-heading">
            <h2>Bullet points</h2>

            <button
              type="button"
              onClick={addBullet}
              disabled={data.bullets.length >= 4}
              className="secondary-button"
            >
              Add bullet
            </button>
          </div>

          <div className="bullet-input-grid">
            {data.bullets.map((bullet, index) => (
              <div className="bullet-input-row" key={index}>
                <div className="bullet-value-control">
                  <input
                    value={bullet}
                    onChange={(event) =>
                      updateBullet(index, event.target.value)
                    }
                  />
                  {wrappedBulletIndices.includes(index) && (
                    <span className="field-hint field-hint-warning">
                      This point wraps onto more than one line in the graphic. Consider shortening it.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeBullet(index)}
                  className="remove-button"
                  aria-label={`Remove bullet ${index + 1}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
            </div>
          </>
        ) : (
          <div className="general-post-fields">
            <label>
              Heading
              <input
                value={generalHeading}
                maxLength={70}
                onChange={(event) => setGeneralHeading(event.target.value)}
                placeholder="Add a heading"
              />
            </label>
            <label>
              Words to bold and underline
              <input
                value={generalEmphasis}
                onChange={(event) => setGeneralEmphasis(event.target.value)}
                placeholder="e.g. Long-term, engineering teams"
              />
            </label>
            <label>
              Supporting paragraph
              <textarea
                value={generalParagraph}
                maxLength={220}
                onChange={(event) => setGeneralParagraph(event.target.value)}
                placeholder="Add a short supporting paragraph"
              />
            </label>
          </div>
        )}

        <button
          type="button"
          onClick={downloadPost}
          disabled={exporting || exportingVideo}
          className="download-button"
        >
          {exportingVideo ? "Preparing MP4..." : exporting ? "Preparing PNG..." : "Download Post"}
        </button>
      </section>

      <section className="preview-panel">
        <header className="preview-panel-heading">
          <span className="preview-panel-kicker">Content Preview</span>
          <h2>{postType === "job" ? "Single Job Template" : "General Post"}</h2>
        </header>

        <div className="social-card-frame" ref={previewFrameRef}>
          <div
            className="preview-card-scale"
            style={mobilePreviewScale === null ? undefined : {
              width: `${1080 * mobilePreviewScale}px`,
              height: `${1080 * mobilePreviewScale}px`,
              flexBasis: `${1080 * mobilePreviewScale}px`,
            }}
          >
            <div
              className="preview-card-transform"
              style={mobilePreviewScale === null ? undefined : {
                transform: `scale(${mobilePreviewScale})`,
              }}
            >
              <div
                ref={graphicRef}
                className={`social-card${postType === "general" ? ` general-card general-card-${generalLayout}` : ""}`}
              >

            <div
              className="social-background"
              style={{
                backgroundImage: `url("/assets/social-background.jpg")`,
              }}
            />

            {postType === "job" ? (
              <>
                {activeVideo ? (
                  <video
                    className="location-video"
                    src={activeVideo}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                  />
                ) : (
                  <div
                    className="location-photo"
                    style={{ backgroundImage: `url("${backgroundImage}")` }}
                  />
                )}
                <div className="card-content">
              <div className="region-row">
                <span>{postLabel.trim().toUpperCase() || "HOT JOBS"}{"\u00a0/"}</span>
                <strong>{region}</strong>
              </div>

              <div className="region-rule" />

              <div className="job-title">
  <img
    className="title-chevron-image"
    src="/assets/hvac-arrows.png"
    alt=""
  />

  <div>
    {(() => {
      const words = data.job_title.trim().split(/\s+/);
      const isSingleWord = words.length === 1;

      const boldText = isSingleWord
        ? data.job_title
        : words.slice(0, -1).join(" ");

      const lightText = isSingleWord
        ? ""
        : words.slice(-1).join(" ");

      return (
        <>
          <span className="title-line title-line-bold">
            {boldText}
          </span>

          {!isSingleWord && (
            <span className="title-line title-line-light">
              {lightText}
            </span>
          )}
        </>
      );
    })()}
  </div>
</div>

              <div className="location">
                {data.locations.join(", ")}
              </div>

              <div className="salary">{data.salary_display}</div>

              <div className="bullet-grid">
                {data.bullets.slice(0, 4).map((bullet, index) => (
                  <div className="bullet-item" data-bullet-index={index} key={index}>
                    <span>•</span>
                    <p>{bullet}</p>
                  </div>
                ))}
              </div>
                </div>

                <footer className="card-footer">
  <div className="footer-logo">
    <img
      src={selectedBrand.logo}
      alt={selectedBrand.name}
    />
  </div>

  <div className="consultant-image">
    <img
      src={selectedConsultant.image}
      alt={selectedConsultant.name}
    />
  </div>

  <div className="contact-details">
    <div className="contact-heading">
      <strong>INTERESTED?</strong>
      <span>GET IN TOUCH</span>
    </div>

    <div className="contact-rule" />

    <div className="contact-row">
      <img
        className="contact-icon-image"
        src="/assets/email.png"
        alt=""
      />
      <a
        className="contact-value"
        href={`mailto:${selectedConsultant.email}`}
      >
        {selectedConsultant.email}
      </a>
    </div>

    <div className="contact-row">
      <img
        className="contact-icon-image"
        src="/assets/phone-call.png"
        alt=""
        />
      <a
        className="contact-value contact-value-phone"
        href={`tel:${selectedConsultant.phone.replace(/[^\d+]/g, "")}`}
      >
        {selectedConsultant.phone}
      </a>
    </div>
  </div>
                </footer>
              </>
            ) : (
              <>
                {activeVideo ? (
                  <video
                    className="general-photo"
                    src={activeVideo}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                  />
                ) : (
                  <img className="general-photo" src={backgroundImage} alt="" />
                )}
                <img
                  className="general-template-overlay"
                  src={generalLayout === "photo-top"
                    ? "/assets/backgrounds/horiz-split.webp"
                    : "/assets/backgrounds/vert-split.webp"}
                  alt=""
                />
                <div
                  className="general-copy"
                  style={{
                    top: generalLayout === "photo-top" ? "455px" : "155px",
                  }}
                >
                  <div className="general-copy-text" style={{ transform: "translateY(10px)" }}>
                    <h3>{renderEmphasizedHeading(generalHeading, generalEmphasis)}</h3>
                    <p>{generalParagraph}</p>
                  </div>
                  <img className="general-logo" src={selectedBrand.logo} alt={selectedBrand.name} />
                </div>
              </>
            )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
