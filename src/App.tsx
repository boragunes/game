import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useGame } from './store/gameStore';
import { AppLayout } from './components/AppLayout';
import { BattleOverlay } from './components/BattleOverlay';
import { LevelUpFlash } from './components/LevelUpFlash';
import { MorningRecap } from './components/MorningRecap';
import { Toasts } from './components/ui';
import { PixelIcon } from './pixel/PixelIcon';

import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import Quests from './screens/Quests';
import Category from './screens/Category';
import World from './screens/World';
import Shop from './screens/Shop';
import Skills from './screens/Skills';
import Hero from './screens/Hero';
import Rewards from './screens/Rewards';
import Stats from './screens/Stats';
import Settings from './screens/Settings';
import SpriteLab from './screens/SpriteLab';

function Loading() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3">
      <div className="animate-bob">
        <PixelIcon name="sword" size={52} />
      </div>
      <p className="font-display text-[10px] uppercase tracking-widest text-parchment/60">Loading…</p>
    </div>
  );
}

export default function App() {
  const init = useGame((s) => s.init);
  const loaded = useGame((s) => s.loaded);
  const onboarded = useGame((s) => s.state?.onboarded ?? false);
  const tickDaily = useGame((s) => s.tickDaily);

  useEffect(() => {
    void init();
  }, [init]);

  // Roll over HP/energy if a new day began while the app was open/backgrounded.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') tickDaily();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [tickDaily]);

  const location = useLocation();
  if (location.pathname === '/devlab') return <SpriteLab />;

  if (!loaded) return <Loading />;

  if (!onboarded) {
    return (
      <>
        <Onboarding />
        <Toasts />
      </>
    );
  }

  return (
    <>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/quests" element={<Quests />} />
          <Route path="/category/:key" element={<Category />} />
          <Route path="/world" element={<World />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/skills/:key" element={<Skills />} />
          <Route path="/hero" element={<Hero />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <BattleOverlay />
      <LevelUpFlash />
      <MorningRecap />
      <Toasts />
    </>
  );
}
