'use client';

import Header from '@/components/ui/Header';
import Ticker from '@/components/ui/Ticker';
import Experience from '@/components/scene/Experience';
import ProductInfo from '@/components/ui/ProductInfo';
import Arrows from '@/components/ui/Arrows';
import ColorTags from '@/components/ui/ColorTags';
import Loader from '@/components/ui/Loader';

export default function HomePage() {
  return (
    <main style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <Loader />
      <Header />
      <Experience />
      <Arrows />
      <ColorTags />
      <ProductInfo />
      <Ticker />
    </main>
  );
}
