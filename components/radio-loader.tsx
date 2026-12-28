'use client';

import dynamic from 'next/dynamic';

export const RadioLoader = dynamic(() => import('./radio.tsx').then(({ Radio }) => Radio), { ssr: false });
