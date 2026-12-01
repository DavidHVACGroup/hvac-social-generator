"use client";

import { useEffect, useRef, useState } from "react";
import { getFontEmbedCSS, toPng } from "html-to-image";
import { signOut, useSession } from "next-auth/react";

import { backgrounds } from "@/data/backgrounds";
import { brands } from "@/data/brands";
import { consultants } from "@/data/consultants";

type GeneratedData = {
  job_title: string;
  locations: string[];
  salary_display: string;
  bullets: string[];
};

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

async function inlineGraphicImages(element: HTMLElement) {
  const restore: Array<() => void> = [];

  const toDataUrl = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load graphic image: ${url}`);

    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        typeof reader.result === "string"
          ? resolve(reader.result)
          : reject(new Error("Could not encode graphic image."));
      reader.onerror = () => reject(reader.error ?? new Error("Could not read graphic image."));
      reader.readAsDataURL(blob);
    });
  };

  try {
    for (const image of element.querySelectorAll<HTMLImageElement>("img")) {
      const source = image.currentSrc || image.src;
      if (!source || source.startsWith("data:")) continue;

      const oldSrc = image.getAttribute("src");
      const oldSrcSet = image.getAttribute("srcset");
      restore.push(() => {
        if (oldSrc === null) image.removeAttribute("src");
        else image.setAttribute("src", oldSrc);
        if (oldSrcSet === null) image.removeAttribute("srcset");
        else image.setAttribute("srcset", oldSrcSet);
      });

      image.removeAttribute("srcset");
      image.src = await toDataUrl(source);
      await image.decode();
    }

    const elements = [element, ...element.querySelectorAll<HTMLElement>("*")];
    const urlPattern = /url\((?:["']?)(.*?)(?:["']?)\)/g;

    for (const child of elements) {
      const background = window.getComputedStyle(child).backgroundImage;
      if (!background || background === "none" || !background.includes("url(")) continue;

      const originalInlineBackground = child.style.backgroundImage;
      let inlineBackground = background;
      const matches = [...background.matchAll(urlPattern)];

      for (const match of matches) {
        const source = match[1];
        if (!source || source.startsWith("data:")) continue;
        const dataUrl = await toDataUrl(new URL(source, document.baseURI).href);
        inlineBackground = inlineBackground.replace(match[0], `url("${dataUrl}")`);
      }

      restore.push(() => {
        child.style.backgroundImage = originalInlineBackground;
      });
      child.style.backgroundImage = inlineBackground;
    }

    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  } catch (error) {
    restore.reverse().forEach((restoreElement) => restoreElement());
    throw error;
  }

  return () => restore.reverse().forEach((restoreElement) => restoreElement());
}

export default function Home() {
  const graphicRef = useRef<HTMLDivElement>(null);
  const previewFrameRef = useRef<HTMLDivElement>(null);
  const { data: session, status } = useSession();

  const [jd, setJd] = useState("");
  const [data, setData] = useState<GeneratedData>(defaultData);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [mobilePreviewScale, setMobilePreviewScale] = useState<number | null>(null);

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

  const downloadGraphic = async () => {
    if (!graphicRef.current) return;

    setExporting(true);

    try {
      // Wait until the browser has loaded the web font before creating the PNG,
      // and inline image assets so mobile Safari embeds them in the PNG.
      await document.fonts.ready;
      const restoreGraphicImages = await inlineGraphicImages(graphicRef.current);

      let dataUrl: string;
      try {
        const fontEmbedCSS = await getFontEmbedCSS(graphicRef.current);
        dataUrl = await toPng(graphicRef.current, {
          width: 1080,
          height: 1080,
          pixelRatio: 1,
          cacheBust: true,
          fontEmbedCSS,
        });
      } finally {
        restoreGraphicImages();
      }

      const safeTitle = data.job_title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const link = document.createElement("a");
      link.download = `${safeTitle || "hvac-social-post"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Export failed:", error);
      alert("The graphic could not be downloaded.");
    } finally {
      setExporting(false);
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

        <div className="editor-grid">
          <label>
            Brand
            <select
              value={selectedBrandId}
              onChange={(event) => {
                const brandId = event.target.value;
                const brand = brands.find((item) => item.id === brandId);

                setSelectedBrandId(brandId);
                setPostLabel(brand?.hotJobsLabel ?? "HOT JOBS");
              }}
            >
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Consultant
            <select
              value={selectedConsultantId}
              onChange={(event) => {
                const consultantId = event.target.value;
                const consultant = consultants.find(
                  (item) => item.id === consultantId,
                );

                setSelectedConsultantId(consultantId);

                if (consultant) {
                  const brand = brands.find(
                    (item) => item.id === consultant.brandId,
                  );

                  if (brand) {
                    setSelectedBrandId(brand.id);
                    setPostLabel(brand.hotJobsLabel);
                  }
                }
              }}
            >
              {consultants.map((consultant) => (
                <option key={consultant.id} value={consultant.id}>
                  {consultant.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Background
            <select
              value={selectedBackgroundId}
              onChange={(event) =>
                handleBackgroundChange(event.target.value)
              }
            >
              {backgrounds.map((background) => (
                <option key={background.id} value={background.id}>
                  {background.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Upload custom background
            <input
              type="file"
              accept="image/*"
              onChange={handleBackgroundUpload}
            />
          </label>
        </div>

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
                <input
                  value={bullet}
                  maxLength={55}
                  onChange={(event) =>
                    updateBullet(index, event.target.value)
                  }
                />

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

        <button
          type="button"
          onClick={downloadGraphic}
          disabled={exporting}
          className="download-button"
        >
          {exporting ? "Preparing PNG..." : "Download PNG"}
        </button>
      </section>

      <section className="preview-panel">
        <header className="preview-panel-heading">
          <span className="preview-panel-kicker">Content Preview</span>
          <h2>Single Job Template</h2>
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
              <div ref={graphicRef} className="social-card">

            <div
              className="social-background"
              style={{
                backgroundImage: `url("/assets/social-background.jpg")`,
              }}
            />

            <div
              className="location-photo"
              style={{
                backgroundImage: `url("${backgroundImage}")`,
              }}
            />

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
                  <div className="bullet-item" key={index}>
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
      {selectedConsultant.email}
    </div>

    <div className="contact-row">
      <img
        className="contact-icon-image"
        src="/assets/phone-call.png"
        alt=""
        />
      <strong>{selectedConsultant.phone}</strong>
    </div>
  </div>
</footer>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
