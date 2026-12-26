export type Month = { readonly year: number; readonly month: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 };

const index = ({ year, month }: Month): number => year * 12 + month - 1;

/** Months from the first to the last, counting both. */
export const monthsInclusive = (first: Month, last: Month): number => index(last) - index(first) + 1;

export const addMonths = (start: Month, months: number): Month => {
  const total = index(start) + months;
  return { year: Math.floor(total / 12), month: ((total % 12) + 1) as Month["month"] };
};

export const monthOf = (date: Date): Month => ({
  year: date.getFullYear(),
  month: (date.getMonth() + 1) as Month["month"],
});

const LONG = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export const monthName = ({ year, month }: Month): string => LONG.format(Date.UTC(year, month - 1));
