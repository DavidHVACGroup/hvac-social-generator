"use client";

import { useEffect, useRef, useState } from "react";
import html2canvas from "html2canvas-pro";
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
      // Wait for fonts and raster assets before drawing the graphic to canvas.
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

      const canvas = await html2canvas(graphicRef.current, {
        width: 1080,
        height: 1080,
        scale: 1,
        backgroundColor: "#00384f",
        useCORS: true,
        allowTaint: false,
        imageTimeout: 20000,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        // The live preview scales its parent on narrow screens. Remove that
        // transform in the cloned document so the PNG stays at native size.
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

          const scaleWrapper = clonedDocument.querySelector<HTMLElement>(
            ".preview-card-scale",
          );
          const transformWrapper = clonedDocument.querySelector<HTMLElement>(
            ".preview-card-transform",
          );
          const clonedCard = clonedDocument.querySelector<HTMLElement>(
            ".social-card",
          );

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
          }
        },
      });
      const dataUrl = canvas.toDataURL("image/png");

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
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
