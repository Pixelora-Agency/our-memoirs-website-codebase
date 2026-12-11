"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppIcons } from "../utils/Icon";

export interface SliderPhotoItem {
  id?: string;
  src: string;
  alt?: string;
  isFrame?: boolean;
  downloadFileName?: string;
}

interface SliderPhotoProps {
  /** Main photobooth frame image URL; always placed first in the carousel. */
  frameSrc?: string;
  /** Additional photos or full URL array. */
  images?: Array<string | SliderPhotoItem>;
  /** Section title shown above the carousel. */
  title?: string;
  /** Shows loading skeletons while parent data is loading. */
  isLoading?: boolean;
}

const DEFAULT_FRAME_IMAGE = "/Images/placeholder/frame.png";
const DEFAULT_DUMMY_IMAGE = "/Images/placeholder/1.png";

const DUMMY_GALLERY_ITEMS: SliderPhotoItem[] = [
  {
    id: "dummy-1",
    src: DEFAULT_DUMMY_IMAGE,
    alt: "Captured Photo 1",
    downloadFileName: "ourmemoirs-photo-1",
  },
  {
    id: "dummy-2",
    src: DEFAULT_DUMMY_IMAGE,
    alt: "Captured Photo 2",
    downloadFileName: "ourmemoirs-photo-2",
  },
  {
    id: "dummy-3",
    src: DEFAULT_DUMMY_IMAGE,
    alt: "Captured Photo 3",
    downloadFileName: "ourmemoirs-photo-3",
  },
  {
    id: "dummy-4",
    src: DEFAULT_DUMMY_IMAGE,
    alt: "Captured Photo 4",
    downloadFileName: "ourmemoirs-photo-4",
  },
];

function getDateStamp() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

interface SliderPhotoCardProps {
  item: SliderPhotoItem;
  index: number;
  isDownloading: boolean;
  onDownload: (item: SliderPhotoItem, index: number) => void;
  onDimensionsChange?: () => void;
}

function SliderPhotoCard({
  item,
  index,
  isDownloading,
  onDownload,
  onDimensionsChange,
}: SliderPhotoCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  // Untuk frame: 'portrait' (3/4) atau 'landscape' (4/3), terdeteksi dari naturalWidth & naturalHeight
  const [frameOrientation, setFrameOrientation] = useState<
    "portrait" | "landscape"
  >("portrait");

  const isFrameCard = Boolean(item.isFrame);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;

    if (isFrameCard && naturalWidth > 0 && naturalHeight > 0) {
      const ratio = naturalWidth / naturalHeight;
      setFrameOrientation(ratio >= 1 ? "landscape" : "portrait");
    }

    setIsLoaded(true);
    onDimensionsChange?.();
  };

  // Frame menyesuaikan hasil deteksi (3/4 atau 4/3); foto biasa tetap 4/3
  const boxClasses = isFrameCard
    ? frameOrientation === "landscape"
      ? "w-[260px] sm:w-[300px] lg:w-[330px] aspect-[4/3]"
      : "w-[175px] sm:w-[195px] lg:w-[210px] aspect-[3/4]"
    : "w-[260px] sm:w-[300px] lg:w-[330px] aspect-[4/3]";

  return (
    <div className="shrink-0 snap-start flex flex-col items-center justify-between gap-3.5 sm:gap-4 select-none">
      <div className="flex-1 flex items-center justify-center w-full">
        <div
          className={`group relative overflow-hidden rounded-md sm:rounded-lg bg-neutral-200/70 shadow-[0_10px_28px_rgba(52,33,20,0.12)] hover:shadow-[0_16px_36px_rgba(52,33,20,0.18)] transition-all duration-300 ${boxClasses}`}
        >
          {!isLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-neutral-200/90 animate-pulse"
            />
          )}

          <Image
            src={item.src}
            alt={item.alt || `Captured Photo ${index + 1}`}
            fill
            draggable={false}
            sizes={
              isFrameCard && frameOrientation === "portrait"
                ? "(max-width: 640px) 175px, (max-width: 1024px) 195px, 210px"
                : "(max-width: 640px) 260px, (max-width: 1024px) 300px, 330px"
            }
            onLoad={handleImageLoad}
            onError={() => setIsLoaded(true)}
            className={`object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
              isLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          void onDownload(item, index);
        }}
        disabled={isDownloading}
        aria-label={`Download ${item.alt || `Photo ${index + 1}`}`}
        className="bg-white text-neutral-800 hover:bg-neutral-50 active:scale-[0.97] border border-neutral-200/80 shadow-xs hover:shadow-md transition-all duration-200 rounded-full py-2.5 px-5 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
      >
        <AppIcons.Download className="w-4 h-4 text-neutral-800 shrink-0" />
        <span className="tracking-[-0.3px]">
          {isDownloading ? "Downloading..." : "Download the Image"}
        </span>
      </button>
    </div>
  );
}

export function SliderPhoto({
  frameSrc,
  images,
  title = "Download Image",
  isLoading = false,
}: SliderPhotoProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({
    isDown: false,
    hasDragged: false,
    startX: 0,
    scrollLeft: 0,
  });

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [downloadingIndex, setDownloadingIndex] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slides = useMemo<SliderPhotoItem[]>(() => {
    const normalizedInput: SliderPhotoItem[] = (images ?? [])
      .map((entry, idx): SliderPhotoItem | null => {
        if (typeof entry === "string") {
          const trimmed = entry.trim();
          if (!trimmed) return null;
          const isFirst = idx === 0;
          return {
            id: `photo-${idx}`,
            src: trimmed,
            alt: isFirst ? "Captured Photobooth Frame" : `Captured Photo ${idx}`,
            isFrame: isFirst,
            downloadFileName: isFirst
              ? "ourmemoirs-frame"
              : `ourmemoirs-photo-${idx}`,
          };
        }

        if (!entry?.src || !entry.src.trim()) return null;
        return {
          ...entry,
          src: entry.src.trim(),
          id: entry.id ?? `photo-${idx}`,
          alt: entry.alt ?? `Captured Photo ${idx + 1}`,
          isFrame: entry.isFrame ?? idx === 0,
        };
      })
      .filter((entry): entry is SliderPhotoItem => entry !== null);

    if (normalizedInput.length > 0) {
      if (frameSrc && frameSrc.trim().length > 0) {
        const trimmedFrame = frameSrc.trim();
        const existingIndex = normalizedInput.findIndex(
          (item) => item.src === trimmedFrame
        );
        if (existingIndex > 0) {
          const [matched] = normalizedInput.splice(existingIndex, 1);
          return [
            { ...matched, isFrame: true },
            ...normalizedInput.map((item) => ({ ...item, isFrame: false })),
          ];
        }
        if (existingIndex === 0) {
          return [
            { ...normalizedInput[0], isFrame: true },
            ...normalizedInput
              .slice(1)
              .map((item) => ({ ...item, isFrame: false })),
          ];
        }
      }
      return normalizedInput;
    }

    return [
      {
        id: "main-frame",
        src: frameSrc?.trim() || DEFAULT_FRAME_IMAGE,
        alt: "Captured Photobooth Frame",
        isFrame: true,
        downloadFileName: "ourmemoirs-frame",
      },
      ...DUMMY_GALLERY_ITEMS.map((item) => ({ ...item, isFrame: false })),
    ];
  }, [frameSrc, images]);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const tolerance = 4;
    setCanScrollLeft(el.scrollLeft > tolerance);
    setCanScrollRight(
      el.scrollLeft + el.clientWidth < el.scrollWidth - tolerance
    );
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = trackRef.current;
    if (!el) return;

    const observer = new ResizeObserver(() => {
      updateScrollButtons();
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, [slides.length, updateScrollButtons]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const scrollByDirection = (direction: "left" | "right") => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const el = trackRef.current;
    if (!el) return;

    dragStateRef.current = {
      isDown: true,
      hasDragged: false,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown) return;
    const el = trackRef.current;
    if (!el) return;

    const x = e.pageX - el.offsetLeft;
    const delta = x - dragStateRef.current.startX;
    if (Math.abs(delta) > 4) {
      dragStateRef.current.hasDragged = true;
    }
    el.scrollLeft = dragStateRef.current.scrollLeft - delta;
  };

  const stopDragging = () => {
    if (!dragStateRef.current.isDown) return;
    dragStateRef.current.isDown = false;
    setIsDragging(false);
    updateScrollButtons();
    window.setTimeout(() => {
      dragStateRef.current.hasDragged = false;
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByDirection("left");
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByDirection("right");
    }
  };

  const handleDownload = async (item: SliderPhotoItem, index: number) => {
    if (dragStateRef.current.hasDragged) {
      dragStateRef.current.hasDragged = false;
      return;
    }

    setDownloadingIndex(index);
    const baseName =
      item.downloadFileName ||
      (item.isFrame ? "ourmemoirs-frame" : `ourmemoirs-photo-${index}`);
    const fileName = `${baseName}-${getDateStamp()}.jpg`;

    try {
      const res = await fetch(item.src, { mode: "cors" });
      if (!res.ok) throw new Error("Failed to fetch image");

      const blob = await res.blob();
      const mimeSubtype = blob.type.split("/")[1]?.split(";")[0];
      const ext =
        mimeSubtype === "jpeg" || !mimeSubtype ? "jpg" : mimeSubtype;
      const finalName = `${baseName}-${getDateStamp()}.${ext}`;

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = finalName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      showToast("Download started!");
    } catch {
      // Fallback jika fetch diblokir CORS atau gagal: tetap pemicu download / buka URL
      const link = document.createElement("a");
      link.href = item.src;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Opening download...");
    } finally {
      setDownloadingIndex(null);
    }
  };

  return (
    <section
      aria-label={title}
      className="w-full max-w-6xl mx-auto mt-12 sm:mt-16 lg:mt-20 pb-6"
    >
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#342114] text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}

      <h2 className="text-center text-2xl sm:text-3xl lg:text-[32px] font-semibold text-[#1F1C1A] tracking-tight mb-6 sm:mb-8 select-none">
        {title}
      </h2>

      {isLoading ? (
        <div className="flex gap-4 sm:gap-5 lg:gap-6 overflow-hidden -mx-4 px-4 sm:mx-0 sm:px-0">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="shrink-0 flex flex-col items-center gap-3.5"
            >
              <div
                className={`${
                  item === 0
                    ? "w-[175px] sm:w-[195px] lg:w-[210px] aspect-[3/4]"
                    : "w-[260px] sm:w-[300px] lg:w-[330px] aspect-[4/3]"
                } rounded-xl sm:rounded-2xl bg-neutral-200/90 animate-pulse`}
              />
              <div className="h-10 w-44 rounded-full bg-neutral-200 animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <div className="relative group/carousel">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollByDirection("left")}
              aria-label="Previous photos"
              className="hidden md:flex absolute left-2 lg:-left-5 top-[42%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 backdrop-blur-xs border border-neutral-200/80 text-neutral-800 shadow-md hover:bg-white hover:scale-105 active:scale-95 transition-all items-center justify-center cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          )}

          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollByDirection("right")}
              aria-label="Next photos"
              className="hidden md:flex absolute right-2 lg:-right-5 top-[42%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 backdrop-blur-xs border border-neutral-200/80 text-neutral-800 shadow-md hover:bg-white hover:scale-105 active:scale-95 transition-all items-center justify-center cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          )}

          <div
            ref={trackRef}
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label="Downloadable captured photos"
            onScroll={updateScrollButtons}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
            onKeyDown={handleKeyDown}
            className={`flex items-end gap-4 sm:gap-5 lg:gap-6 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-2 scroll-px-4 sm:scroll-px-2 focus:outline-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
              isDragging
                ? "cursor-grabbing scroll-auto snap-none"
                : "cursor-grab scroll-smooth snap-x snap-mandatory"
            }`}
          >
            {slides.map((item, index) => (
              <SliderPhotoCard
                key={`${item.id ?? "slide"}-${item.src}-${index}`}
                item={item}
                index={index}
                isDownloading={downloadingIndex === index}
                onDownload={handleDownload}
                onDimensionsChange={updateScrollButtons}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default SliderPhoto;