"use client";

import { Play, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VideoPlayerProps {
  url: string | null;
  className?: string;
}

export function VideoPlayer({ url, className }: VideoPlayerProps) {
  if (!url) return null;

  // 📺 Helper to identify video source
  const getEmbedData = (videoUrl: string) => {
    // 1. YouTube
    const ytRegex = /^https?:\/\/(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const ytMatch = videoUrl.match(ytRegex);
    if (ytMatch) {
      return { 
        type: 'youtube', 
        embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1` 
      };
    }

    // 2. Vimeo
    const vimeoRegex = /^https?:\/\/(?:www\.)?vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)(?:$|\/|\?)/;
    const vimeoMatch = videoUrl.match(vimeoRegex);
    if (vimeoMatch) {
      return { 
        type: 'vimeo', 
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?h=0&badge=0&autopause=0&player_id=0&app_id=58479` 
      };
    }

    // 3. Direct MP4
    if (videoUrl.endsWith('.mp4') || videoUrl.includes('/storage/v1/object/public/')) {
      return { type: 'direct', embedUrl: videoUrl };
    }

    return null;
  };

  const embedData = getEmbedData(url);

  if (!embedData) {
    return (
      <div className={cn("aspect-video bg-muted rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-3 text-center p-xl", className)}>
        <AlertCircle className="w-12 h-12 text-muted-foreground opacity-30" />
        <div>
          <p className="text-14 font-bold text-foreground/60">URL de vídeo não suportada</p>
          <p className="text-12 text-muted-foreground">O link fornecido não parece ser YouTube, Vimeo ou MP4 direto.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("aspect-video bg-black rounded-xl overflow-hidden shadow-2xl relative group", className)}>
      {embedData.type === 'direct' ? (
        <video 
          src={embedData.embedUrl} 
          controls 
          className="w-full h-full object-contain"
          poster="/video-fallback.jpg"
        >
          Seu navegador não suporta a visualização de vídeos MP4.
        </video>
      ) : (
        <iframe
          src={embedData.embedUrl}
          className="absolute top-0 left-0 w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title="Video Player"
        />
      )}
    </div>
  );
}
