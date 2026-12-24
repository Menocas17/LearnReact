"use client";

import { useState } from "react";
import type { VideoRef } from "@/content/types";

function params(v: VideoRef, autoplay: boolean) {
  const p = new URLSearchParams();
  if (v.start) p.set("start", String(v.start));
  if (v.end) p.set("end", String(v.end));
  if (autoplay) p.set("autoplay", "1");
  const q = p.toString();
  return q ? `?${q}` : "";
}

/** Fachada: no se carga el iframe de YouTube hasta que el alumno pulsa reproducir. */
function VideoPlayer({ v }: { v: VideoRef }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-subtle">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}${params(v, true)}`}
          title={v.title}
          allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Reproducir vídeo: ${v.title}`}
          className="group absolute inset-0 flex size-full items-center justify-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <span className="absolute inset-0 bg-black/30 transition-colors group-hover:bg-black/20" />
          <span
            aria-hidden
            className="relative flex size-16 items-center justify-center rounded-full bg-black/75 pl-1 text-2xl text-white shadow-lg transition-transform group-hover:scale-105"
          >
            ▶
          </span>
        </button>
      )}
    </div>
  );
}

export function VideoList({ videos }: { videos: readonly VideoRef[] }) {
  return (
    <div className="space-y-6">
      {videos.map((v) => (
        <figure key={v.youtubeId} className="space-y-2">
          <VideoPlayer v={v} />
          <figcaption className="space-y-1 text-sm">
            <p className="font-medium">
              {v.title} <span className="text-muted">· {v.channel} · {v.lang === "es" ? "Español" : "Inglés"}</span>
            </p>
            <p className="text-muted">
              <span className="font-medium text-foreground">En qué fijarte:</span> {v.focus}
            </p>
            <p>
              <a
                href={`https://www.youtube.com/watch?v=${v.youtubeId}${v.start ? `&t=${v.start}s` : ""}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center text-primary hover:underline sm:min-h-0"
              >
                Ver en YouTube
                <span className="sr-only"> (se abre en una pestaña nueva)</span>
                <span aria-hidden> ↗</span>
              </a>
            </p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
