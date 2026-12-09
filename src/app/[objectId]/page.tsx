import { Suspense } from "react";
import Home from ".";

interface PageProps {
  params: Promise<{ objectId: string }>;
}

async function fetchImageUrl(objectId: string): Promise<string | null> {
  if (!objectId) return null;

  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
  const url = new URL("/web/get-image", baseUrl);
  url.searchParams.set("object-id", objectId);

  try {
    const res = await fetch(url.toString(), {
      cache: "no-store",
    });

    if (!res.ok) return null;

    const data: { getUrl?: string } = await res.json();
    return data.getUrl ?? null;
  } catch {
    return null;
  }
}

async function DynamicPhotoContent({
  params,
}: {
  params: Promise<{ objectId: string }>;
}) {
  const { objectId } = await params;
  const imageUrl = await fetchImageUrl(objectId);

  return <Home objectId={objectId} imageUrl={imageUrl} isLoading={false} />;
}

export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<Home isLoading />}>
      <DynamicPhotoContent params={params} />
    </Suspense>
  );
}
