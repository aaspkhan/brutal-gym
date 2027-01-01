import { useEffect } from 'react';
import { LangProvider } from './i18n/lang';
import { Coach } from './sections/Coach';
import { Faq } from './sections/Faq';
import { Footer } from './sections/Footer';
import { Gallery } from './sections/Gallery';
import { Header, MobileBar } from './sections/Header';
import { Hero } from './sections/Hero';
import { Join } from './sections/Join';
import { Offer } from './sections/Offer';
import { Reviews } from './sections/Reviews';
import { Toolkit } from './sections/Toolkit';
import { Training } from './sections/Training';
import { Visit } from './sections/Visit';
import { land } from './ui/open';

export default function App() {
  useEffect(() => {
    const el = document.getElementById(location.hash.slice(1));
    if (el) land(el);
  }, []);
  return (
    <LangProvider>
      <a className="skip" href="#training">Skip to content</a>
      <Header />
      <main>
        <Hero />
        <Offer />
        <Training />
        <Gallery />
        <Toolkit />
        <Coach />
        <Visit />
        <Reviews />
        <Join />
        <Faq />
      </main>
      <Footer />
      <MobileBar />
    </LangProvider>
  );
}
