// Every 0.1 s of the film: name tags and stamps that leave the frame, reach into the like/comment rail or sit
// on a caption pill (a tag over the caption hides both; the token film's PENGHITUNG tag did, for two cuts).
//   node record.mjs --project DIR --stills 0 --dir /tmp/sweep --eval "$(cat sweep-tags.js)"
// prints [t, name, left, top, right, bottom] for each offender; [] means clean. (A stamp's first frame or two
// overshoot on purpose: it slams in at 1.55x.)
(() => {
  const out = [];
  const D = window.__film.duration;
  for (let t = 0; t < D; t += 0.1) {
    window.__film.seek(t);
    const cap = document.querySelector(".film-caption");
    const pills = cap && +getComputedStyle(cap).opacity > 0.05
      ? [...cap.querySelectorAll(".film-pill")].map((p) => p.getBoundingClientRect()).filter((p) => p.width > 0) : [];
    const onCaption = (r) => pills.some((p) => r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top);
    for (const e of document.querySelectorAll("[data-tag]")) {
      if (e.style.opacity !== "1") continue;
      const r = e.getBoundingClientRect();
      const bad = r.left < 8 || r.right > 532 || (r.right > 470 && r.bottom > 480 && r.top < 860);
      if (bad || onCaption(r)) out.push([+t.toFixed(1), e.dataset.tag + (bad ? "" : " on caption"), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]);
    }
    const s = document.querySelector(".film-stamp");
    if (s && +getComputedStyle(s).opacity > 0.5) {
      const r = s.getBoundingClientRect();
      const bad = r.left < 0 || r.right > 540 || (r.right > 470 && r.bottom > 480 && r.top < 860);
      if (bad || onCaption(r)) out.push([+t.toFixed(1), "stamp " + s.textContent + (bad ? "" : " on caption"), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]);
    }
  }
  return out;
})()
