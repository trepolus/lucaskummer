/** Copies the command beside it. Stays hidden without script, because then it could not do anything. */
export const copyButton = (button: HTMLButtonElement, command: string): void => {
  const label = button.textContent;
  let back: ReturnType<typeof setTimeout> | undefined;
  button.hidden = false;
  button.addEventListener("click", async () => {
    const isCopied = await navigator.clipboard.writeText(command).then(() => true, () => false);
    button.textContent = isCopied ? "Copied" : "Please select it";
    clearTimeout(back);
    back = setTimeout(() => { button.textContent = label; }, 1800);
  });
};
