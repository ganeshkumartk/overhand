'use client';
import { askForQuote } from './quote-drawer';
import { Button } from './ui';
export const QuoteButton = ({ season, children = 'Get a quote', className }: { season?: string; children?: string; className?: string }) => <Button className={className} onClick={() => askForQuote(season)}>{children}</Button>;
