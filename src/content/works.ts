export type Work = {
  readonly name: string;
  readonly line: string;
  readonly link?: string;
};

export const WORKS: readonly Work[] = [
  { name: "MousePods", line: "AirPods as a head mouse", link: "https://starman-tech.github.io/mousepods/" },
  { name: "Rabbit warren", line: "A Mac stand, printed at home" },
  { name: "Neon hi-fi remote", line: "One button per mood" },
];
