import type {Metadata} from 'next';
import type {ReactNode} from 'react';

import {Familjen_Grotesk, Schibsted_Grotesk} from 'next/font/google';
import './globals.css';
import {SiteFooter, SiteHeader} from '@/features/site-shell';

const body = Schibsted_Grotesk({subsets: ['latin'], variable: '--font-body'});
const heading = Familjen_Grotesk({subsets: ['latin'], variable: '--font-heading'});

export const metadata: Metadata = {
  title: {default: 'Event Desk', template: '%s · Event Desk'},
  description: 'An AI booking desk for an invented hotel. Read event requests or write your own.',
};

type RootLayoutProps = {children: ReactNode};

const RootLayout = ({children}: RootLayoutProps) => (
  <html lang="en" className={`${body.variable} ${heading.variable}`}>
    <body className="flex min-h-dvh flex-col font-sans antialiased">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 sm:px-8">{children}</main>

      <SiteFooter />
    </body>
  </html>
);

export default RootLayout;
