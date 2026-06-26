import { Outlet } from 'react-router-dom';
import { Hud } from './Hud';
import { TabBar } from './TabBar';
import { Stage } from './Stage';

export function AppLayout() {
  return (
    <Stage>
      <div className="flex h-full flex-col">
        <Hud />
        <main className="mx-auto w-full max-w-xl flex-1 overflow-y-auto px-3 py-4">
          <Outlet />
        </main>
        <TabBar />
      </div>
    </Stage>
  );
}
