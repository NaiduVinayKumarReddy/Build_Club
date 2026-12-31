"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { MoveHorizontal } from "lucide-react";

/** "Beyond the blueprint", literally: drag the cut and the drawing turns into the machine. */
export function BuildStage() {
  const stage = useRef<HTMLDivElement>(null);

  const move = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cut = Number(e.target.value);
    // Straight to the element: the picture follows the finger without rendering anything again
    if (stage.current) {
      stage.current.style.animation = "none";
      stage.current.style.setProperty("--cut", `${cut}%`);
    }
    e.target.setAttribute("aria-valuetext", `${cut}% drawing, ${100 - cut}% machine`);
  };

  return (
    <div ref={stage} className="build-stage aspect-[16/10] bg-white sm:aspect-[16/9] lg:aspect-auto lg:h-full">
      <Image
        src="/images/light/activity-cycles.webp"
        alt="Four-wheeled rover with an aluminium frame, shown half as a line drawing and half as the finished machine"
        fill
        priority
        quality={85}
        sizes="(max-width: 1024px) 100vw, 66vw"
        className="object-cover"
      />
      <div className="build-drawing">
        <Image
          src="/images/blueprint/rover.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
        />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        defaultValue={50}
        onChange={move}
        aria-label="Turn the drawing into the machine"
        aria-valuetext="50% drawing, 50% machine"
        className="build-range"
      />
      <span className="build-cut" aria-hidden="true">
        <span className="build-handle">
          <MoveHorizontal className="h-6 w-6" />
        </span>
      </span>
    </div>
  );
}
