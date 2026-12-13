import { Suspense } from "react";
import { redirect } from "next/navigation";
import Home from ".";

interface PageProps {
  params: Promise<{ objectId: string }>;
}

interface GetImageResponse {
  getUrl?: string | string[] | null;
}

async function fetchImageUrl(
  objectId: string,
): Promise<string | string[] | null> {
  if (!objectId) return null;

  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
  const url = new URL("/web/get-image", baseUrl);

  url.searchParams.set("object-id", objectId);

  try {
    const res = await fetch(url, { cache: "no-store" });

    if (!res.ok) return null;

    const data = (await res.json()) as GetImageResponse;
    return data.getUrl ?? null;
  } catch (err) {
    console.error("fetchImageUrl error:", err);
    return null;
  }
}

async function DynamicPhotoContent({ params }: PageProps) {
  const { objectId } = await params;
  const imageUrl = await fetchImageUrl(objectId);

  if (!imageUrl || (Array.isArray(imageUrl) && !imageUrl.length)) {
    redirect("/");
  }

  return <Home objectId={objectId} imageUrl={imageUrl} />;
}

export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<Home isLoading />}>
      <DynamicPhotoContent params={params} />
    </Suspense>
  );
}
