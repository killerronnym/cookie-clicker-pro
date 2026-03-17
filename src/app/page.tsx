'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const GameClient = dynamic(() => import('@/components/game/GameClient'), {
  ssr: false,
  loading: () => <div className="p-10 text-white">Lade Game Client...</div>
});

export default function Home() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return <div className="bg-black h-screen" />;

  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center">
      <div className="absolute top-0 left-0 p-2 text-[10px] text-zinc-800">v1.0.3</div>
      <GameClient />
    </main>
  );
}
