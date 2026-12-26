import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge the custom font sizes so they don't clash with text colours.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display", "display-sm", "headline-lg", "headline-md", "title-lg",
            "title-md", "body-lg", "body-md", "body-sm", "label-lg", "label-md",
            "mono-lg", "mono-md", "mono-sm",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
