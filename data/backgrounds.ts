export type Background = {
  id: string;
  name: string;
  image: string;
  region: string;
};

export const backgrounds: Background[] = [
  {
    id: "scotland",
    name: "Scotland",
    image: "/assets/backgrounds/scotland.jpg",
    region: "Scotland",
  },
  {
    id: "scotland-2",
    name: "Scotland 2",
    image: "/assets/backgrounds/scotland-2.jpg",
    region: "Scotland",
  },
];