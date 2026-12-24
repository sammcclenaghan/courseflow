import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge needs to know the theme's custom scale names so overrides win.
const twMerge = extendTailwindMerge<"border-ui">({
  extend: {
    theme: {
      spacing: ["control-sm", "control-md", "control-lg"],
      radius: ["pill", "tray"],
      text: ["axis", "title"],
      shadow: ["ui-sm", "ui-md", "ui-lg"],
      "font-weight": ["strong"],
      ease: ["press", "overlay", "toggle"],
      font: ["display"],
    },
    // Theme utilities that would otherwise be read as border colors or shadows and dropped.
    classGroups: {
      "border-ui": [{ border: ["ui"] }],
      "bg-image": ["bg-dashed"], // the preview's dashes are an image: keep the fill beside them
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
