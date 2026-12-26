export type Kana = { readonly sign: string; readonly sound: string };

/** The first signs one learns: the vowels and the k row. */
export const KANA: readonly Kana[] = [
  { sign: "あ", sound: "a" }, { sign: "い", sound: "i" }, { sign: "う", sound: "u" }, { sign: "え", sound: "e" }, { sign: "お", sound: "o" },
  { sign: "か", sound: "ka" }, { sign: "き", sound: "ki" }, { sign: "く", sound: "ku" }, { sign: "け", sound: "ke" }, { sign: "こ", sound: "ko" },
];
