import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest { return { name: SITE.name, short_name: SITE.name, description: 'Corporate gifts from Bengaluru, everyday and handmade', start_url: '/', display: 'browser', background_color: '#f6f8f7', theme_color: '#c3d6da', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] }; }
