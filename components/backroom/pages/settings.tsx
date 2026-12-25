import type { Metadata } from 'next';
import { getSettings } from '@/lib/store';
import { Frame } from '../frame';
import { enter } from '../guard';
import { SettingsForm } from '../settings';
import { Title } from '../ui';
export const metadata: Metadata = { title: 'Settings' };
export default async function Page() { const who = await enter(); return <Frame who={who} at="settings"><Title>Settings</Title><SettingsForm settings={await getSettings()} user={who.user} /></Frame>; }
