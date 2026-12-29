import React from "react";

const CORNERS = [
  "left-0 top-0 border-l-2 border-t-2 origin-top-left",
  "right-0 top-0 border-r-2 border-t-2 origin-top-right",
  "bottom-0 right-0 border-b-2 border-r-2 origin-bottom-right",
  "bottom-0 left-0 border-b-2 border-l-2 origin-bottom-left",
];

/** Corner marks drawn around a photo, the way a part is framed on a blueprint. */
export function DraftingMarks() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute -inset-2 lg:-inset-3">
      {CORNERS.map((corner) => (
        <span
          key={corner}
          className={`drafting-mark absolute h-7 w-7 border-workshop-amber lg:h-10 lg:w-10 ${corner}`}
        />
      ))}
    </span>
  );
}
