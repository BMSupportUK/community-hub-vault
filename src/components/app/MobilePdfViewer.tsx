import { useEffect, useRef, useState } from "react";
import { Loader2, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { findPdfMatches, type PdfSearchItem } from "@/lib/pdf-document-search";
import type { PDFPageProxy } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

function PdfPage({ page, width, highlights = [] }: { page: PDFPageProxy; width: number; highlights?: PdfSearchItem[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    const unscaled = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / unscaled.width });
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const context = canvas.getContext("2d");
    if (!context) return;
    canvas.width = Math.floor(viewport.width * pixelRatio);
    canvas.height = Math.floor(viewport.height * pixelRatio);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;
    const task = page.render({
      canvasContext: context,
      viewport,
      transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
    });
    return () => task.cancel();
  }, [page, width]);

  const viewport = page.getViewport({ scale: Math.max(1, width) / page.getViewport({ scale: 1 }).width });
  return <div className="relative max-w-full">
    <canvas ref={canvasRef} className="block max-w-full bg-white shadow-md" />
    {highlights.map((item, index) => {
      const [x, y] = viewport.convertToViewportPoint(item.transform[4] ?? 0, item.transform[5] ?? 0);
      const height = Math.max(item.height * viewport.scale, 3);
      return <span key={index} aria-hidden className="pointer-events-none absolute bg-yellow-300/40 ring-1 ring-yellow-500/70" style={{ left: x, top: y - height, width: item.width * viewport.scale, height }} />;
    })}
  </div>;
}

export function MobilePdfViewer({ url, data, title, paginated = false, searchable = false }: { url?: string; data?: Uint8Array; title: string; paginated?: boolean; searchable?: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pages, setPages] = useState<PDFPageProxy[]>([]);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [textPages, setTextPages] = useState<PdfSearchItem[][]>([]);
  const [searchReady, setSearchReady] = useState(false);
  const [query, setQuery] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const matches = findPdfMatches(textPages, query);
  const searchActive = Boolean(query.trim());
  const activeMatch = matches[matchIndex];

  useEffect(() => {
    setPages([]); setError(false); setPageNumber(1); setTextPages([]); setSearchReady(false); setQuery(""); setMatchIndex(0);
    let cancelled = false;
    let loadingTask: ReturnType<typeof import("pdfjs-dist")["getDocument"]> | null = null;
    void import("pdfjs-dist").then(async (pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
      loadingTask = pdfjs.getDocument(data ? { data: data.slice() } : { url });
      try {
        const loaded = await loadingTask.promise;
        if (cancelled) return;
        const loadedPages = await Promise.all(
          Array.from({ length: loaded.numPages }, (_, index) => loaded.getPage(index + 1)),
        );
        if (!cancelled) setPages(loadedPages);
        if (searchable) {
          const text: PdfSearchItem[][] = [];
          for (const page of loadedPages) {
            if (cancelled) return;
            const content = await page.getTextContent();
            text.push(content.items.filter((item): item is typeof item & PdfSearchItem => "str" in item));
          }
          if (!cancelled) { setTextPages(text); setSearchReady(true); }
        }
      } catch {
        if (!cancelled) setError(true);
      }
    });
    return () => {
      cancelled = true;
      void loadingTask?.destroy();
    };
  }, [url, data, searchable]);

  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [pageNumber, matchIndex]);

  function moveMatch(direction: number) {
    if (!matches.length) return;
    const index = (matchIndex + direction + matches.length) % matches.length;
    setMatchIndex(index); setPageNumber(matches[index]!.page);
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const updateWidth = () => setWidth(Math.max(1, container.clientWidth));
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} aria-label={`${title} document`} className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-lg bg-muted p-1">
      {searchable && <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-card p-2">
        <div className="relative min-w-0 flex-1 basis-48"><Search aria-hidden className="absolute left-2 top-2.5 size-4 text-muted-foreground" /><Input className="pl-8" aria-label="Search channels in document" placeholder="Search channels in document…" disabled={!searchReady} value={query} onChange={(event) => {
          const value = event.target.value; setQuery(value); setMatchIndex(0);
          const first = findPdfMatches(textPages, value)[0]; if (first) setPageNumber(first.page);
        }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); moveMatch(event.shiftKey ? -1 : 1); } }} /></div>
        <span className="text-sm text-muted-foreground" role="status">{!searchReady ? "Preparing search…" : !searchActive ? "Search all pages" : matches.length ? `${matchIndex + 1} of ${matches.length} matches` : "No matching channels"}</span>
        <Button size="icon" variant="ghost" aria-label="Previous match" disabled={!matches.length} onClick={() => moveMatch(-1)}><ChevronLeft /></Button>
        <Button size="icon" variant="ghost" aria-label="Next match" disabled={!matches.length} onClick={() => moveMatch(1)}><ChevronRight /></Button>
        <Button size="icon" variant="ghost" aria-label="Clear document search" disabled={!searchActive} onClick={() => { setQuery(""); setMatchIndex(0); }}><X /></Button>
      </div>}
      {paginated && pages.length > 0 && <div className="flex shrink-0 items-center justify-center gap-4 border-b border-border bg-card p-2">
        <Button size="icon" variant="ghost" aria-label="Previous page" title="Previous page" disabled={pageNumber === 1} onClick={() => setPageNumber((n) => n - 1)}><ChevronLeft /></Button>
        <span className="min-w-24 text-center text-sm text-foreground" aria-live="polite">Page {pageNumber} of {pages.length}</span>
        <Button size="icon" variant="ghost" aria-label="Next page" title="Next page" disabled={pageNumber === pages.length} onClick={() => setPageNumber((n) => n + 1)}><ChevronRight /></Button>
      </div>}
      {error ? (
        <div className="grid min-h-48 place-items-center px-4 text-center text-sm text-muted-foreground">
          This guide could not be displayed. Please close it and try again.
        </div>
      ) : pages.length === 0 ? (
        <div className="grid min-h-48 place-items-center text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : (
        <div ref={scrollRef} className="flex min-h-0 min-w-0 flex-1 flex-col items-center gap-2 overflow-y-auto">
          {(paginated ? pages.slice(pageNumber - 1, pageNumber) : pages).map((page) => <PdfPage key={page.pageNumber} page={page} width={width - 8} highlights={activeMatch?.page === page.pageNumber ? activeMatch.items : []} />)}
        </div>
      )}
    </div>
  );
}