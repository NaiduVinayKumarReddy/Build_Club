import React from "react";
import { DraftingMarks } from "@/components/motion/DraftingMarks";

/** The club emblem while drafting corners are drawn around it. */
export function LoaderMark() {
  return (
    <span className="loader-mark" aria-hidden="true">
      {/* A tiny file, wanted at once: the image optimizer would only add a detour */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/emblem.webp" alt="" width={72} height={72} />
      <DraftingMarks />
    </span>
  );
}

/**
 * Runs before anything is painted, so the page never flashes first. The screen lifts once photos,
 * fonts and scripts are in, after 2.5 seconds at the latest, and shows once per browser tab.
 * Somebody scanning a team pass, working in the CMS or preferring less motion never sees it.
 */
const SCRIPT = `(function(){try{
var d=document.documentElement,s=sessionStorage,start=Date.now(),done=false;
if(s.getItem("bc-opened")||/^\\/(admin|team-pass)/.test(location.pathname)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
s.setItem("bc-opened","1");d.dataset.opening="on";
function lift(){if(done)return;done=true;setTimeout(function(){d.dataset.opening="lift";setTimeout(function(){delete d.dataset.opening},450)},Math.max(0,700-(Date.now()-start)))}
addEventListener("load",function(){document.fonts?document.fonts.ready.then(lift,lift):lift()});
setTimeout(lift,2500);
}catch(e){}})()`;

export function OpeningScreen() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div className="opening-screen" aria-hidden="true">
        <LoaderMark />
        <span className="opening-name">BUILD CLUB</span>
        <span className="opening-line" />
      </div>
    </>
  );
}
