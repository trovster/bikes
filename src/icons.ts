import ArrowLeft02Icon from "@hugeicons/core-free-icons/ArrowLeft02Icon";
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import DialpadCircle01Icon from "@hugeicons/core-free-icons/DialpadCircle01Icon";
import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon";

const icons = {
  "arrow-left": ArrowLeft02Icon,
  "arrow-right": ArrowRight02Icon,
  "arrow-up-right": ArrowUpRight01Icon,
  close: Cancel01Icon,
  collection: DialpadCircle01Icon,
  info: InformationCircleIcon,
};

/** Mount the official Hugeicons SVG data without a UI framework. */
export function mountIcons() {
  for (const svg of document.querySelectorAll<SVGSVGElement>(
    "svg[data-icon]",
  )) {
    const icon = icons[svg.dataset.icon as keyof typeof icons];
    svg.setAttribute("focusable", "false");
    svg.replaceChildren(
      ...icon.map(([tag, attributes]) => {
        const shape = document.createElementNS(
          "http://www.w3.org/2000/svg",
          tag,
        );
        for (const [attribute, value] of Object.entries(attributes)) {
          if (attribute === "key") continue;
          shape.setAttribute(
            attribute.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
            String(value),
          );
        }
        return shape;
      }),
    );
  }
}
