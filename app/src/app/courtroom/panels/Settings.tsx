'use client';

import type { Player, Snap } from '../play/player';

function Choice<T extends string | number | boolean>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return <div className="ct-set"><h3 id={`set-${label}`}>{label}</h3><div className="ct-chips" role="group" aria-labelledby={`set-${label}`}>{options.map(([v, t]) => <button key={t} className="ct-btn" aria-pressed={v === value} onClick={() => onPick(v)}>{t}</button>)}</div></div>;
}
export function SettingsPanel({ s, player, film, onFilm }: { s: Snap; player: Player; film: boolean; onFilm: (on: boolean) => void }) {
  return (
    <>
      <h2>Sound and picture</h2>
      <div className="ct-scroll">
        <Choice label="Words" value={s.lang} options={[['en', 'English'], ['he', 'עברית']]} onPick={(v) => player.setLang(v)} />
        <Choice label="How much to hear" value={s.mode} options={[['moments', 'Key moments'], ['full', 'In full']]} onPick={(v) => player.setMode(v)} />
        <Choice label="Speed" value={s.rate} options={[[0.75, '¾'], [1, 'Normal'], [1.25, '1¼'], [1.5, '1½'], [2, 'Double']]} onPick={(v) => player.setRate(v)} />
        <Choice label="Picture" value={film} options={[[true, 'Film of 1961'], [false, 'Colour']]} onPick={onFilm} />
        <Choice label="Sound" value={s.wantSound} options={[[true, 'Original tapes'], [false, 'Off']]} onPick={(v) => player.setSound(v)} />
        <p className="ct-sum">The tapes carry the hearing as it was: Hebrew, German, and the other languages witnesses spoke. Nobody has timed them line by line, so the words on screen can be a minute or so ahead of the sound, or behind it.</p>
        {s.wantSound && s.tape && (
          <div className="ct-set"><h3>Line up this tape</h3>
            <div className="ct-chips"><button className="ct-btn" onClick={() => player.nudge(-15)}>Sound 15 s earlier</button><button className="ct-btn" onClick={() => player.nudge(15)}>Sound 15 s later</button>{s.shift !== 0 && <button className="ct-btn" onClick={() => player.nudge(0)}>Undo</button>}</div>
            {s.sound === 'on' && <div className="ct-chips"><button className="ct-btn" onClick={() => player.hearing(s.cue)}>I hear the line on screen now</button></div>}
            <p className="ct-small">{s.shift ? `Moved by ${s.shift > 0 ? '+' : '−'}${Math.abs(s.shift)} seconds. ` : ''}Kept in this browser for this tape.</p>
          </div>
        )}
        <div className="ct-set"><h3>What is real here</h3>
          <p className="ct-sum">The words are the court record, in English and in Hebrew. The sound is the court’s own recording, kept by the Israel State Archives. The witnesses are their photographs from the trial, set in the room and not animated.</p>
          <p className="ct-sum">The room, the judges, counsel, Eichmann, the staff and the public are models. Their faces were shaped to press photographs of 1961; what the camera did not see is estimated. Where the camera looks, and when, is our choice.</p>
          <p className="ct-small">Photographs for the models: Israel Government Press Office, 1961, public domain, by way of Wikimedia Commons. Figures built with MakeHuman (CC0). Wood, cloth and plaster from Poly Haven scans (CC0).</p>
        </div>
      </div>
    </>
  );
}
