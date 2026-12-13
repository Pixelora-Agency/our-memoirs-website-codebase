import { redirect } from "next/navigation";
import { ActionButtons } from "../component/ActionButtons";
import { HeaderLogo } from "../component/HeaderLogo";
import { PhotoFrame } from "../component/PhotoFrame";
import { SliderPhoto } from "../component/SliderPhoto";
import { SocialContacts } from "../component/SocialContacts";

interface HomeProps {
  imageUrl?: string | string[] | null;
  objectId?: string;
  isLoading?: boolean;
}

const FALLBACK_IMAGE = "/Images/placeholder/frame.png";

function normalizeImageUrls(imageUrl?: string | string[] | null): string[] {
  if (!imageUrl) return [];

  const rawList = Array.isArray(imageUrl) ? imageUrl : [imageUrl];
  return rawList
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function Home({
  imageUrl,
  objectId,
  isLoading = false,
}: HomeProps) {
  const imageUrls = normalizeImageUrls(imageUrl);
  if (!imageUrls[0]) {
    redirect("../");
  }
  const resolvedImageSrc = imageUrls[0];

  return (
    <main
      data-object-id={objectId}
      className="overflow-hidden min-h-screen w-full bg-[#F5F5F5] flex flex-col justify-center items-center px-4 py-6 sm:px-6 sm:py-10 lg:px-12 selection:bg-primary/20"
    >
      <div className="w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-16 xl:gap-24">
        {/* Mobile Header: Visible only on mobile/tablet (< lg) */}
        <header className="md:hidden w-full flex justify-center mb-4">
          <HeaderLogo />
        </header>

        {/* Left Section: Photobooth Frame Presentation */}
        <section
          aria-label="Photo Preview"
          className="flex justify-center items-center w-full lg:w-auto my-2 lg:my-0"
        >
          {isLoading ? (
            <div
              aria-busy="true"
              aria-label="Loading photo frame"
              className="w-[260px] sm:w-[320px] lg:w-[360px] aspect-[3/4] rounded-2xl bg-neutral-200/90 animate-pulse flex flex-col items-center justify-center gap-3 shadow-xs border border-neutral-300/70"
            >
              <div className="h-8 w-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
              <span className="text-xs sm:text-sm font-medium text-neutral-600">
                Loading your photo...
              </span>
            </div>
          ) : (
            <PhotoFrame
              imageSrc={resolvedImageSrc}
              alt="Captured Photobooth Frame"
            />
          )}
        </section>

        <section
          aria-label="Photo Actions and Info"
          className="flex flex-col items-center text-center mt-5 lg:mt-0 gap-6 sm:gap-4 max-w-sm w-full"
        >
          <div className="hidden lg:block mb-1">
            <HeaderLogo />
          </div>

          {/* Date Badge */}
          <div className="inline-flex items-center justify-center px-3 py-1 rounded-[14px] bg-primary text-white text-sm md:text-[18px] font-medium tracking-[-0.96px] shadow-xs select-none">
            01 November 2026
          </div>

          {/* Headline */}
          <div className="text-center select-none">
            <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-semibold text-[#1F1C1A] tracking-tight leading-[100%] tracking-[-2.56px]">
              <span>Your Photo is</span>
              <span className="block mt-0.5">
                Captured{" "}
                <span className="font-pinyon font-[family-name:var(--font-pinyon-script)] font-normal italic text-[36px] sm:text-[44px] lg:text-[48px] text-primary">
                  Perfecty
                </span>
              </span>
            </h1>
          </div>

          {/* Download & Share Actions */}
          {isLoading ? (
            <div className="w-full flex flex-col items-center gap-3 py-2">
              <div className="h-11 w-full rounded-full bg-neutral-200 animate-pulse" />
              <div className="h-10 w-3/4 rounded-full bg-neutral-200 animate-pulse" />
            </div>
          ) : (
            <ActionButtons
              imageSrc={resolvedImageSrc}
              downloadFileName="ourmemoirs"
              googleDriveUrl="https://drive.google.com"
            />
          )}

          {/* Help & Social Contacts Footer */}
          <div className="mt-1 flex flex-col items-center gap-3">
            <div className="text-center text-xs sm:text-[13px] text-neutral-600 font-medium leading-snug">
              <p>Having Trouble or any suggestion?</p>
              <p className="mt-0.5 font-semibold text-neutral-700">
                Contact Us!
              </p>
            </div>

            <SocialContacts
              whatsappUrl="https://wa.me/"
              email="mailto:support@ourmemoirs.com"
              instagramUrl="https://instagram.com/"
              tiktokUrl="https://tiktok.com/"
            />
          </div>
        </section>
      </div>

      <SliderPhoto
        frameSrc={imageUrls[0]}
        images={imageUrls}
        isLoading={isLoading}
      />
    </main>
  );
}
