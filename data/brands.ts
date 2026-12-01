export type Brand = {
  id: string;
  name: string;
  logo: string;
  hotJobsLabel: string;
  defaultConsultantId: string;
  defaultBackgroundId: string;
};

export const brands: Brand[] = [
  {
    id: "hvac",
    name: "HVAC Recruitment",
    logo: "/assets/hvac-logo-white.png",
    hotJobsLabel: "HOT JOBS",
    defaultConsultantId: "rob-phillips",
    defaultBackgroundId: "scotland",
  },
  {
    id: "apacfm",
    name: "APAC FM Recruitment",
    logo: "/assets/apacfm-logo-white.png",
    hotJobsLabel: "HOT JOBS",
    defaultConsultantId: "skye-felix",
    defaultBackgroundId: "sydney",
  },
  {
    id: "fmhvac",
    name: "FM & HVAC Recruitment",
    logo: "/assets/fmhvac-logo-white.png",
    hotJobsLabel: "HOT JOBS",
    defaultConsultantId: "jake-smith",
    defaultBackgroundId: "san-diego",
  },
];