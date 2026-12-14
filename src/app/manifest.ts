import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Evolving Canvas — Tactile Audio-Visual Sanctuary',
    short_name: 'Evolving Canvas',
    description:
      'Living torn-paper collage, modular indie soundscapes, and a private Visual Diary supporting independent artists.',
    start_url: './',
    display: 'standalone',
    background_color: '#14171B',
    theme_color: '#14171B',
    orientation: 'portrait-primary',
    categories: ['health', 'lifestyle', 'music', 'art'],
  };
}
