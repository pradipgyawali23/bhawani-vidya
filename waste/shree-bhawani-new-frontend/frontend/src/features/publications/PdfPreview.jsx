import React, { useEffect, useRef, useState } from "react";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { t } from "../../i18n/i18n";
GlobalWorkerOptions.workerSrc = worker;

export default function PdfPreview({ url }) {
  const canvas = useRef(null);
  const [pdf, set] = useState(null),
    [index, go] = useState(1),
    [zoom, scale] = useState(1),
    [error, fail] = useState(false);
  useEffect(() => {
    const task = getDocument({
      url,
      isEvalSupported: false,
      useSystemFonts: true,
    });
    let active = true;
    task.promise
      .then((doc) => {
        if (active) set(doc);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      task.destroy();
    };
  }, [url]);
  useEffect(() => {
    if (!pdf) return;
    let active = true,
      render;
    async function draw() {
      const page = await pdf.getPage(index);
      if (!active) return;
      const el = canvas.current;
      const view = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({
        scale: Math.min((1600 * zoom) / view.width, 2800 / view.height),
      });
      el.width = Math.round(viewport.width);
      el.height = Math.round(viewport.height);
      render = page.render({ canvas: el, viewport });
      await render.promise;
    }
    draw().catch(() => {
      if (active) fail(true);
    });
    return () => {
      active = false;
      render?.cancel();
    };
  }, [pdf, index, zoom]);
  if (error)
    return (
      <p role="alert">{t("Preview unavailable. Download the file instead.")}</p>
    );
  if (!pdf) return <p role="status">{t("Loading document…")}</p>;
  return (
    <>
      <div className="reader-bar">
        <button
          aria-label={t("Previous page")}
          disabled={index === 1}
          onClick={() => go(index - 1)}
        >
          <ChevronLeft />
        </button>
        <span aria-live="polite">
          {index} / {pdf.numPages}
        </span>
        <button
          aria-label={t("Next page")}
          disabled={index >= pdf.numPages}
          onClick={() => go(index + 1)}
        >
          <ChevronRight />
        </button>
        <button
          aria-label={t("Zoom out")}
          disabled={zoom <= 1}
          onClick={() => scale(zoom - 0.5)}
        >
          <ZoomOut />
        </button>
        <button
          aria-label={t("Zoom in")}
          disabled={zoom >= 2}
          onClick={() => scale(zoom + 0.5)}
        >
          <ZoomIn />
        </button>
      </div>
      <div className="paper" tabIndex={0}>
        <canvas
          ref={canvas}
          aria-label={t("PDF preview")}
          style={{ width: zoom * 100 + "%" }}
        />
      </div>
    </>
  );
}
