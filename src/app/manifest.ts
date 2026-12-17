import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Canvas',
    short_name: 'Canvas',
    description:
      'Living watercolor canvas, modular indie soundscapes, and a private Visual Diary supporting independent artists.',
    start_url: './',
    display: 'standalone',
    background_color: '#14171B',
    theme_color: '#14171B',
    orientation: 'portrait-primary',
    categories: ['health', 'lifestyle', 'music', 'art'],
  };
}
