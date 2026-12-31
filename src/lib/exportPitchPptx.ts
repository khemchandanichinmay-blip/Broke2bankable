import PptxGenJS from "pptxgenjs";
import {
  PITCH_DECK_META,
  PITCH_SLIDES,
  type PitchSlide,
  type SlideCard,
} from "../data/pitchDeckData";

// Palette matching Broke2Bankable obsidian-black + shining-emerald theme (hex without #)
const C = {
  bg: "020504",
  surface: "08130E",
  surfaceAlt: "0C1F17",
  border: "1A4A35",
  borderBright: "00E676",
  emerald: "00E676",
  emeraldSoft: "4ADE80",
  teal: "2DD4BF",
  gold: "F59E0B",
  goldSoft: "FCD34D",
  white: "ECFDF5",
  text: "CBD5E1",
  muted: "94A3B8",
  darkText: "020504",
};

const FONT = "Segoe UI";

function accentHex(accent?: "emerald" | "gold" | "teal"): string {
  if (accent === "gold") return C.gold;
  if (accent === "teal") return C.teal;
  return C.emerald;
}

function addChrome(slide: PptxGenJS.Slide, data: PitchSlide, total: number) {
  slide.background = { color: C.bg };

  // Subtle top accent line
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.06,
    fill: { color: C.emerald },
    line: { color: C.emerald, width: 0 },
  });

  // Glowing bottom wave stroke motif (layered slim horizontal ribbons)
  slide.addShape("rect", {
    x: 0,
    y: 7.36,
    w: 13.333,
    h: 0.04,
    fill: { color: C.emerald, transparency: 55 },
    line: { color: C.emerald, width: 0 },
  });
  slide.addShape("rect", {
    x: 0,
    y: 7.42,
    w: 13.333,
    h: 0.08,
    fill: { color: C.surfaceAlt },
    line: { color: C.surfaceAlt, width: 0 },
  });

  if (data.layout !== "cover") {
    // Tag pill
    slide.addShape("roundRect", {
      x: 0.6,
      y: 0.34,
      w: 3.4,
      h: 0.28,
      rectRadius: 0.06,
      fill: { color: C.surfaceAlt },
      line: { color: C.border, width: 1 },
    });
    slide.addText(data.tag, {
      x: 0.68,
      y: 0.36,
      w: 3.24,
      h: 0.24,
      fontFace: FONT,
      fontSize: 8.5,
      bold: true,
      color: C.emeraldSoft,
      valign: "middle",
    });

    // Slide counter top-right
    slide.addText(`${String(data.number).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, {
      x: 11.4,
      y: 0.34,
      w: 1.33,
      h: 0.28,
      fontFace: FONT,
      fontSize: 10,
      bold: true,
      color: C.emeraldSoft,
      align: "right",
      valign: "middle",
    });

    // Title
    slide.addText(data.title, {
      x: 0.6,
      y: 0.72,
      w: 12.1,
      h: 0.56,
      fontFace: FONT,
      fontSize: 25,
      bold: true,
      color: C.white,
    });

    // Subtitle
    slide.addText(data.subtitle, {
      x: 0.6,
      y: 1.26,
      w: 11.9,
      h: 0.42,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.muted,
    });
  }

  // Footer
  slide.addText(
    data.footerNote
      ? `Broke2Bankable  ·  ${data.footerNote}`
      : "Broke2Bankable  ·  Multilingual AI Co-Founder",
    {
      x: 0.6,
      y: 7.02,
      w: 10.6,
      h: 0.28,
      fontFace: FONT,
      fontSize: 8.5,
      color: C.muted,
      valign: "middle",
    }
  );
  slide.addText("Broke2Bankable", {
    x: 11.2,
    y: 7.02,
    w: 1.53,
    h: 0.28,
    fontFace: FONT,
    fontSize: 9,
    bold: true,
    color: C.emerald,
    align: "right",
    valign: "middle",
  });

  // Speaker notes
  slide.addNotes(data.speakerNotes);
}

function drawCard(
  slide: PptxGenJS.Slide,
  card: SlideCard,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const acc = accentHex(card.accent);
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    rectRadius: 0.1,
    fill: { color: C.surface },
    line: { color: C.border, width: 1.1 },
  });
  // Thin top accent stripe
  slide.addShape("rect", {
    x: x + 0.12,
    y,
    w: w - 0.24,
    h: 0.045,
    fill: { color: acc },
    line: { color: acc, width: 0 },
  });

  let cursorY = y + 0.16;
  if (card.badge) {
    slide.addText(card.badge, {
      x: x + 0.2,
      y: cursorY,
      w: w - 0.4,
      h: 0.22,
      fontFace: FONT,
      fontSize: 8,
      bold: true,
      color: acc,
    });
    cursorY += 0.24;
  }

  slide.addText(card.title, {
    x: x + 0.2,
    y: cursorY,
    w: w - 0.4,
    h: 0.34,
    fontFace: FONT,
    fontSize: 13.5,
    bold: true,
    color: C.white,
  });
  cursorY += 0.34;

  if (card.subtitle) {
    slide.addText(card.subtitle, {
      x: x + 0.2,
      y: cursorY - 0.04,
      w: w - 0.4,
      h: 0.2,
      fontFace: FONT,
      fontSize: 8.5,
      color: C.muted,
    });
    cursorY += 0.2;
  }

  const bulletRuns = card.bullets.map((b) => ({
    text: b,
    options: {
      bullet: { code: "25B8", color: acc },
      color: C.text,
      fontSize: 9.8,
      fontFace: FONT,
      breakLine: true,
      paraSpaceAfter: 5,
    },
  }));

  slide.addText(bulletRuns, {
    x: x + 0.18,
    y: cursorY + 0.04,
    w: w - 0.36,
    h: Math.max(0.5, y + h - cursorY - 0.16),
    valign: "top",
  });
}

function renderCoverSlide(slide: PptxGenJS.Slide, data: PitchSlide) {
  // Subtle glow block behind hero
  slide.addShape("ellipse", {
    x: 8.8,
    y: 0.5,
    w: 5.5,
    h: 5.5,
    fill: { color: C.emerald, transparency: 90 },
    line: { color: C.emerald, transparency: 78, width: 1 },
  });

  // Top badge
  slide.addShape("roundRect", {
    x: 0.75,
    y: 1.05,
    w: 3.45,
    h: 0.36,
    rectRadius: 0.08,
    fill: { color: C.surfaceAlt },
    line: { color: C.emerald, width: 1 },
  });
  slide.addText(data.tag, {
    x: 0.85,
    y: 1.08,
    w: 3.25,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9,
    bold: true,
    color: C.emeraldSoft,
    align: "center",
    valign: "middle",
  });

  // Big brand title
  slide.addText(
    [
      { text: "Broke2", options: { color: C.white, bold: true } },
      { text: "Bankable", options: { color: C.emerald, bold: true } },
    ],
    {
      x: 0.75,
      y: 1.75,
      w: 11.4,
      h: 1.15,
      fontFace: FONT,
      fontSize: 56,
    }
  );

  // Subtitle
  slide.addText(data.subtitle, {
    x: 0.75,
    y: 3.0,
    w: 9.2,
    h: 1.0,
    fontFace: FONT,
    fontSize: 18,
    color: C.text,
    lineSpacingMultiple: 1.25,
  });

  // Accent bar
  slide.addShape("rect", {
    x: 0.75,
    y: 4.18,
    w: 2.2,
    h: 0.06,
    fill: { color: C.emerald },
    line: { color: C.emerald, width: 0 },
  });

  // 4 Hero Stat Cards
  const stats = data.stats ?? [];
  const gap = 0.28;
  const cw = (11.83 - gap * 3) / 4;
  stats.forEach((s, idx) => {
    const x = 0.75 + idx * (cw + gap);
    slide.addShape("roundRect", {
      x,
      y: 4.7,
      w: cw,
      h: 1.48,
      rectRadius: 0.1,
      fill: { color: C.surface },
      line: { color: C.border, width: 1.2 },
    });
    slide.addText(s.value, {
      x: x + 0.22,
      y: 4.92,
      w: cw - 0.44,
      h: 0.56,
      fontFace: FONT,
      fontSize: 27,
      bold: true,
      color: idx === 3 ? C.goldSoft : C.emerald,
    });
    slide.addText(s.label, {
      x: x + 0.22,
      y: 5.48,
      w: cw - 0.44,
      h: 0.28,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: C.white,
    });
    if (s.sub) {
      slide.addText(s.sub, {
        x: x + 0.22,
        y: 5.76,
        w: cw - 0.44,
        h: 0.24,
        fontFace: FONT,
        fontSize: 9.5,
        color: C.muted,
      });
    }
  });
}

function renderTwoCol(slide: PptxGenJS.Slide, data: PitchSlide) {
  const cols = data.columns ?? [];
  const gap = 0.36;
  const cw = (12.13 - gap) / 2;
  cols.slice(0, 2).forEach((col, i) => {
    const x = 0.6 + i * (cw + gap);
    const acc = col.accent === "gold" ? C.gold : C.emerald;

    slide.addShape("roundRect", {
      x,
      y: 1.9,
      w: cw,
      h: 4.85,
      rectRadius: 0.12,
      fill: { color: C.surface },
      line: { color: C.border, width: 1.2 },
    });
    slide.addShape("rect", {
      x: x + 0.18,
      y: 1.9,
      w: cw - 0.36,
      h: 0.055,
      fill: { color: acc },
      line: { color: acc, width: 0 },
    });
    if (col.badge) {
      slide.addText(col.badge, {
        x: x + 0.28,
        y: 2.14,
        w: cw - 0.56,
        h: 0.24,
        fontFace: FONT,
        fontSize: 8.5,
        bold: true,
        color: acc,
      });
    }
    slide.addText(col.heading, {
      x: x + 0.28,
      y: 2.4,
      w: cw - 0.56,
      h: 0.42,
      fontFace: FONT,
      fontSize: 16.5,
      bold: true,
      color: C.white,
    });
    const runs = col.items.map((item) => {
      const splitIdx = item.indexOf(":");
      if (splitIdx > 0 && splitIdx < 42) {
        return [
          {
            text: `${item.slice(0, splitIdx + 1)} `,
            options: {
              bullet: { code: "25B8", color: acc },
              bold: true,
              color: C.white,
              fontSize: 10.6,
              fontFace: FONT,
            },
          },
          {
            text: item.slice(splitIdx + 1).trim(),
            options: {
              color: C.text,
              fontSize: 10.5,
              fontFace: FONT,
              breakLine: true,
              paraSpaceAfter: 9,
            },
          },
        ];
      }
      return [
        {
          text: item,
          options: {
            bullet: { code: "25B8", color: acc },
            color: C.text,
            fontSize: 10.5,
            fontFace: FONT,
            breakLine: true,
            paraSpaceAfter: 9,
          },
        },
      ];
    });
    slide.addText(runs.flat(), {
      x: x + 0.26,
      y: 2.95,
      w: cw - 0.52,
      h: 3.6,
      valign: "top",
    });
  });
}

function renderStatsAndCards(slide: PptxGenJS.Slide, data: PitchSlide) {
  const stats = data.stats ?? [];
  if (stats.length > 0) {
    const gap = 0.25;
    const sw = (12.13 - gap * (stats.length - 1)) / stats.length;
    stats.forEach((s, idx) => {
      const x = 0.6 + idx * (sw + gap);
      slide.addShape("roundRect", {
        x,
        y: 1.9,
        w: sw,
        h: 1.28,
        rectRadius: 0.1,
        fill: { color: C.surfaceAlt },
        line: { color: idx === 3 ? C.gold : C.border, width: 1.2 },
      });
      slide.addText(s.value, {
        x: x + 0.2,
        y: 2.08,
        w: sw - 0.4,
        h: 0.48,
        fontFace: FONT,
        fontSize: 24,
        bold: true,
        color: idx === 3 ? C.goldSoft : C.emerald,
      });
      slide.addText(s.label, {
        x: x + 0.2,
        y: 2.58,
        w: sw - 0.4,
        h: 0.26,
        fontFace: FONT,
        fontSize: 11.5,
        bold: true,
        color: C.white,
      });
      if (s.sub) {
        slide.addText(s.sub, {
          x: x + 0.2,
          y: 2.84,
          w: sw - 0.4,
          h: 0.22,
          fontFace: FONT,
          fontSize: 9,
          color: C.muted,
        });
      }
    });
  }

  const cards = data.cards ?? [];
  if (cards.length > 0) {
    const gap = 0.28;
    const cw = (12.13 - gap * (cards.length - 1)) / cards.length;
    cards.forEach((card, idx) => {
      drawCard(slide, card, 0.6 + idx * (cw + gap), 3.45, cw, 3.25);
    });
  }
}

function renderModuleMap(slide: PptxGenJS.Slide, data: PitchSlide) {
  const cards = data.cards ?? [];
  const gapX = 0.26;
  const gapY = 0.24;
  const cw = (12.13 - gapX * 2) / 3;
  const ch = 2.3;

  cards.slice(0, 6).forEach((card, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    drawCard(
      slide,
      card,
      0.6 + col * (cw + gapX),
      1.9 + row * (ch + gapY),
      cw,
      ch
    );
  });
}

function renderTableSlide(slide: PptxGenJS.Slide, data: PitchSlide) {
  if (!data.table) return;
  const headerRow: PptxGenJS.TableRow = data.table.headers.map((h) => ({
    text: h,
    options: {
      fill: { color: C.surfaceAlt },
      color: C.emeraldSoft,
      bold: true,
      fontSize: 10.5,
      fontFace: FONT,
      margin: [0.08, 0.12, 0.08, 0.12],
      border: { type: "solid", color: C.emerald, pt: 1 },
    },
  }));

  const bodyRows: PptxGenJS.TableRow[] = data.table.rows.map((r, rIdx) =>
    r.cells.map((cell, cIdx) => ({
      text: cell,
      options: {
        fill: { color: rIdx % 2 === 0 ? C.surface : "06100C" },
        color: cIdx === 0 ? C.white : cIdx === 1 ? C.goldSoft : C.text,
        bold: cIdx === 0,
        fontSize: 9.8,
        fontFace: FONT,
        margin: [0.06, 0.12, 0.06, 0.12],
        border: { type: "solid", color: C.border, pt: 0.75 },
      },
    }))
  );

  slide.addTable([headerRow, ...bodyRows], {
    x: 0.6,
    y: 1.92,
    w: 12.13,
    colW: [3.2, 3.25, 5.68],
    rowH: 0.48,
    valign: "middle",
  });
}

function renderTimeline(slide: PptxGenJS.Slide, data: PitchSlide) {
  const items = data.timeline ?? [];
  const gapX = 0.28;
  const gapY = 0.24;
  const cw = (12.13 - gapX * 2) / 3;
  const ch = 2.25;

  items.slice(0, 6).forEach((item, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 0.6 + col * (cw + gapX);
    const y = 1.92 + row * (ch + gapY);

    slide.addShape("roundRect", {
      x,
      y,
      w: cw,
      h: ch,
      rectRadius: 0.1,
      fill: { color: C.surface },
      line: { color: C.border, width: 1.2 },
    });

    // Step badge
    slide.addShape("roundRect", {
      x: x + 0.2,
      y: y + 0.2,
      w: 0.56,
      h: 0.34,
      rectRadius: 0.06,
      fill: { color: C.emerald },
      line: { color: C.emerald, width: 0 },
    });
    slide.addText(item.step, {
      x: x + 0.2,
      y: y + 0.2,
      w: 0.56,
      h: 0.34,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: C.darkText,
      align: "center",
      valign: "middle",
    });

    slide.addText(item.time, {
      x: x + 0.88,
      y: y + 0.24,
      w: cw - 1.08,
      h: 0.26,
      fontFace: FONT,
      fontSize: 9.5,
      bold: true,
      color: C.goldSoft,
      valign: "middle",
    });

    slide.addText(item.title, {
      x: x + 0.2,
      y: y + 0.72,
      w: cw - 0.4,
      h: 0.42,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.white,
    });

    slide.addText(item.detail, {
      x: x + 0.2,
      y: y + 1.18,
      w: cw - 0.4,
      h: 0.88,
      fontFace: FONT,
      fontSize: 9.8,
      color: C.text,
      valign: "top",
    });
  });
}

function renderRoadmap(slide: PptxGenJS.Slide, data: PitchSlide) {
  const cards = data.cards ?? [];
  const gap = 0.28;
  const cw = (12.13 - gap * 2) / 3;
  cards.slice(0, 3).forEach((card, idx) => {
    drawCard(slide, card, 0.6 + idx * (cw + gap), 1.9, cw, 3.35);
  });

  const stats = data.stats ?? [];
  if (stats.length > 0) {
    const sGap = 0.25;
    const sw = (12.13 - sGap * (stats.length - 1)) / stats.length;
    stats.forEach((s, idx) => {
      const x = 0.6 + idx * (sw + sGap);
      slide.addShape("roundRect", {
        x,
        y: 5.52,
        w: sw,
        h: 1.2,
        rectRadius: 0.1,
        fill: { color: C.surfaceAlt },
        line: { color: idx === 3 ? C.emerald : C.border, width: 1.1 },
      });
      slide.addText(s.value, {
        x: x + 0.18,
        y: 5.66,
        w: sw - 0.36,
        h: 0.42,
        fontFace: FONT,
        fontSize: 22,
        bold: true,
        color: idx === 3 ? C.goldSoft : C.emerald,
      });
      slide.addText(s.label, {
        x: x + 0.18,
        y: 6.08,
        w: sw - 0.36,
        h: 0.24,
        fontFace: FONT,
        fontSize: 10.5,
        bold: true,
        color: C.white,
      });
      if (s.sub) {
        slide.addText(s.sub, {
          x: x + 0.18,
          y: 6.32,
          w: sw - 0.36,
          h: 0.22,
          fontFace: FONT,
          fontSize: 8.8,
          color: C.muted,
        });
      }
    });
  }
}

export async function downloadPitchDeckPptx(): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 (16:9 widescreen)
  pptx.author = PITCH_DECK_META.presenter;
  pptx.company = "Broke2Bankable";
  pptx.title = PITCH_DECK_META.title;
  pptx.subject = PITCH_DECK_META.subtitle;

  const total = PITCH_SLIDES.length;

  for (const data of PITCH_SLIDES) {
    const slide = pptx.addSlide();
    addChrome(slide, data, total);

    switch (data.layout) {
      case "cover":
        renderCoverSlide(slide, data);
        break;
      case "two-col":
        renderTwoCol(slide, data);
        break;
      case "stats-grid":
        renderStatsAndCards(slide, data);
        break;
      case "module-map":
        renderModuleMap(slide, data);
        break;
      case "table":
        renderTableSlide(slide, data);
        break;
      case "timeline":
        renderTimeline(slide, data);
        break;
      case "roadmap":
        renderRoadmap(slide, data);
        break;
      default:
        renderTwoCol(slide, data);
    }
  }

  await pptx.writeFile({ fileName: PITCH_DECK_META.fileName });
}
