import { PixelCanvas } from '@/pixel/PixelCanvas';
import { heroIdleFrames, type Build, type Scholar } from '@/pixel/hero';
import { CREATURES, creatureFrames } from '@/pixel/enemies';
import { STUDY_FRAMES, BENCH_FRAMES } from '@/pixel/activities';
import { tintedPalette } from '@/pixel/palette';

const builds: Build[] = [0, 1, 2, 3];
const scholars: Scholar[] = [0, 1, 2, 3];
const buildName = ['Lean', 'Fit', 'Muscular', 'Hulking'];
const scholarName = ['—', 'Glasses', 'Robe', 'Tome'];

export default function SpriteLab() {
  return (
    <div className="min-h-full overflow-auto p-4">
      <h1 className="mb-3 font-display text-sm text-gold">Sprite Lab — Hero evolution</h1>
      <p className="mb-4 font-body text-base text-parchment/60">
        Rows = Sports physique · Columns = Academics scholar tier
      </p>
      <table className="border-collapse">
        <thead>
          <tr>
            <th></th>
            {scholars.map((s) => (
              <th key={s} className="px-2 font-ui text-[9px] uppercase text-int">
                {scholarName[s]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {builds.map((b) => (
            <tr key={b}>
              <td className="pr-2 font-ui text-[9px] uppercase text-str">{buildName[b]}</td>
              {scholars.map((s) => (
                <td key={s} className="p-2">
                  <div className="flex items-center justify-center rounded border border-wood-dark bg-black/30 p-1">
                    <PixelCanvas frames={heroIdleFrames({ build: b, scholar: s })} size={112} fps={2} shadow />
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mb-2 mt-6 font-display text-[11px] text-gold">Creatures</h2>
      <div className="flex flex-wrap gap-2">
        {Object.keys(CREATURES).map((key) => (
          <div key={key} className="flex flex-col items-center rounded border border-wood-dark bg-black/30 p-1">
            <PixelCanvas frames={creatureFrames(key)} size={96} fps={2} shadow />
            <span className="font-ui text-[8px] uppercase text-parchment/50">{key}</span>
          </div>
        ))}
      </div>

      <h2 className="mb-2 mt-6 font-display text-[11px] text-gold">Activities</h2>
      <div className="flex flex-wrap gap-2">
        <div className="rounded border border-wood-dark bg-black/30 p-1">
          <PixelCanvas frames={STUDY_FRAMES} size={140} fps={2} palette={tintedPalette('#f2c14e')} />
          <p className="text-center font-ui text-[8px] uppercase text-parchment/50">study</p>
        </div>
        <div className="rounded border border-wood-dark bg-black/30 p-1">
          <PixelCanvas frames={BENCH_FRAMES} size={140} fps={2} palette={tintedPalette('#f2c14e')} />
          <p className="text-center font-ui text-[8px] uppercase text-parchment/50">bench</p>
        </div>
      </div>

      <h2 className="mb-2 mt-6 font-display text-[11px] text-gold">Tints</h2>
      <div className="flex flex-wrap gap-2">
        {['#f2c14e', '#c0392b', '#2e6fb0', '#2e9e5b', '#7e57c2'].map((t) => (
          <div key={t} className="rounded border border-wood-dark bg-black/30 p-1">
            <PixelCanvas frames={heroIdleFrames({ build: 2, scholar: 2 })} size={112} fps={2} palette={tintedPalette(t)} shadow />
          </div>
        ))}
      </div>
    </div>
  );
}
