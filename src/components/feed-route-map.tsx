"use client";

import Image from "next/image";
import { useState } from "react";
import { RouteMapArtwork, type RouteVariant } from "@/components/route-map-artwork";

export function FeedRouteMap({
  imageUrl,
  from,
  to,
  variant,
}: {
  imageUrl: string | null;
  from: string;
  to: string;
  variant: RouteVariant;
}) {
  const [failed, setFailed] = useState(false);
  if (!imageUrl || failed) return <RouteMapArtwork variant={variant} from={from} to={to} />;

  return (
    <div className="ride-preview-map feed-route-map-real">
      <Image
        src={imageUrl}
        alt={`Kaart met route van ${from} naar ${to}`}
        width={640}
        height={300}
        sizes="(max-width: 760px) 90vw, (max-width: 1000px) 45vw, 30vw"
        className="ride-preview-map-image"
        unoptimized
        onError={() => setFailed(true)}
      />
    </div>
  );
}
