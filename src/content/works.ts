export type Work = {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  /** Said only when the picture behind the page is there. */
  readonly aboutScene?: string;
  readonly link?: { readonly label: string; readonly href: string };
  readonly picture?: { readonly src: string; readonly alt: string; readonly width: number; readonly height: number };
};

export const WORKS: readonly Work[] = [
  {
    id: "warren",
    name: "Rabbit warren",
    text: "A stand that holds a Mac above the desk, with a rabbit living in it. Designed in code, printed in my cellar.",
    aboutScene: "You are looking at its 3D model, made of the same splats as my name.",
  },
  {
    id: "mousepods",
    name: "MousePods",
    text: "Turn your head and the cursor moves: AirPods as a mouse, on Linux. It took reading a protocol Apple never documented.",
    link: { label: "See MousePods", href: "https://starman-tech.github.io/mousepods/" },
    picture: {
      src: "/src/pictures/mousepods.webp",
      alt: "MousePods app showing the live orientation of an AirPod and curves of its rotation speed",
      width: 1100,
      height: 717,
    },
  },
  {
    id: "hifi-remote",
    name: "Neon hi-fi remote",
    text: "One button per mood. A Raspberry Pi turns on the amplifier, picks the input and starts the music.",
    picture: {
      src: "/src/pictures/hifi-remote.webp",
      alt: "Remote control page in neon colours with large buttons for scenes",
      width: 840,
      height: 1494,
    },
  },
];
