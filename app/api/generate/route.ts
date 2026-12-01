import { NextResponse } from "next/server";
import { auth } from "@/auth";

type GeneratedData = {
  job_title: string;
  locations: string[];
  salary_display: string;
  bullets: string[];
};

function cleanLine(line: string): string {
  return line
    .replace(/^[•\-–—*]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function findSalary(text: string): string {
  const salaryPatterns = [
    /£\s?\d{1,3}(?:,\d{3})?(?:\s?[-–]\s?£?\s?\d{1,3}(?:,\d{3})?)?(?:\s?(?:per annum|pa|p\.a\.|a year|annual))?/i,
    /\$\s?\d{1,3}(?:,\d{3})?(?:\s?[-–]\s?\$?\s?\d{1,3}(?:,\d{3})?)?(?:\s?(?:per annum|pa|p\.a\.|a year|annual))?/i,
    /\d{1,3}(?:,\d{3})?\s?[-–]\s?\d{1,3}(?:,\d{3})?\s?(?:per annum|pa|p\.a\.|a year)/i,
  ];

  for (const pattern of salaryPatterns) {
    const match = text.match(pattern);

    if (match) {
      return match[0].trim();
    }
  }

  return "Salary available on application";
}

function findJobTitle(lines: string[]): string {
  const ignoredPatterns = [
    /salary/i,
    /location/i,
    /benefits/i,
    /job description/i,
    /about the role/i,
    /responsibilities/i,
    /requirements/i,
    /on-call/i,
  ];

  const likelyTitle = lines.find((line) => {
    const cleaned = cleanLine(line);

    return (
      cleaned.length >= 4 &&
      cleaned.length <= 70 &&
      !ignoredPatterns.some((pattern) => pattern.test(cleaned)) &&
      !/[£$]\d/.test(cleaned)
    );
  });

  return likelyTitle || "HVAC Engineer";
}

function findLocations(text: string): string[] {
  const labelledLocation = text.match(
    /(?:location|based in|area)\s*[:\-]\s*([^\n]+)/i,
  );

  if (labelledLocation?.[1]) {
    return labelledLocation[1]
      .split(/,|\/|\band\b/i)
      .map(cleanLine)
      .filter(Boolean)
      .slice(0, 3);
  }

  return ["Location TBC"];
}

function findBullets(lines: string[]): string[] {
  const excludedPatterns = [
    /salary/i,
    /job title/i,
    /location/i,
    /job description/i,
    /about the role/i,
    /responsibilities/i,
    /requirements/i,
    /on-call/i,
  ];

  const candidates = lines
    .map(cleanLine)
    .filter((line) => {
      return (
        line.length >= 12 &&
        line.length <= 100 &&
        !excludedPatterns.some((pattern) => pattern.test(line))
      );
    });

  return [...new Set(candidates)].slice(0, 6);
}

const localPreviewEnabled = process.env.NODE_ENV === "development" && process.env.HVAC_LOCAL_PREVIEW === "true";

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!localPreviewEnabled && !session?.user?.email) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const body = await request.json();
    const jd = typeof body.jd === "string" ? body.jd.trim() : "";

    if (!jd) {
      return NextResponse.json(
        { error: "A job description is required." },
        { status: 400 },
      );
    }

    const lines = jd
      .split(/\r?\n/)
      .map(cleanLine)
      .filter(Boolean);

    const result: GeneratedData = {
      job_title: findJobTitle(lines),
      locations: findLocations(jd),
      salary_display: findSalary(jd),
      bullets: findBullets(lines),
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Generate route failed:", error);

    return NextResponse.json(
      { error: "Unable to generate the post." },
      { status: 500 },
    );
  }
}
