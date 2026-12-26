/** Letters of 7 rows for the terminal. One sign here is two characters wide on the screen. */
const LETTERS: Readonly<Record<string, readonly string[]>> = {
  L: ["#    ", "#    ", "#    ", "#    ", "#    ", "#    ", "#####"],
  U: ["#   #", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  C: [" ####", "#    ", "#    ", "#    ", "#    ", "#    ", " ####"],
  A: [" ### ", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  S: [" ####", "#    ", "#    ", " ### ", "    #", "    #", "#### "],
  K: ["#   #", "#  # ", "# #  ", "##   ", "# #  ", "#  # ", "#   #"],
  M: ["#   #", "## ##", "# # #", "# # #", "#   #", "#   #", "#   #"],
  E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"],
  R: ["#### ", "#   #", "#   #", "#### ", "# #  ", "#  # ", "#   #"],
};

export const ROWS = 7;
export const COLUMNS = 72;

/** Whether there is paint at a place, for every row and column of the screen. The word stands in the middle. */
export const bitmap = (word: string): boolean[][] =>
  Array.from({ length: ROWS }, (_, row) => {
    const signs = [...word].map((letter) => {
      const rows = LETTERS[letter];
      if (!rows) throw new Error(`no terminal letter for ${letter}`);
      return rows[row]!;
    });
    const wide = [...signs.join(" ")].flatMap((sign) => [sign === "#", sign === "#"]);
    const left = Math.floor((COLUMNS - wide.length) / 2);
    return Array.from({ length: COLUMNS }, (_, column) => wide[column - left] ?? false);
  });
