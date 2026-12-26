export type Work = {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  /** Said only when the picture behind the page is there. */
  readonly aboutScene?: string;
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
