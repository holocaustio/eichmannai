// Which way the camera looks while the trial plays, in the manner of the 1961 television recording: on whoever speaks, staying with the
// witness through short questions, and now and then on someone who is listening.
import { SHOTS } from '../engine/cast';
import type { Cue, Scene } from './script';

const LISTEN: Record<string, string[]> = {
  opening: ['eichmann', 'hall', 'bench'], witnesses: ['eichmann', 'witnessClose', 'bench', 'witnessClose'], defence: ['eichmannClose', 'bench', 'servatius'],
  accused: ['eichmannClose', 'bench', 'hausner'], verdict: ['eichmann', 'hall', 'bench'],
};
export class Director {
  private now = ''; private home = ''; private held = 0; private turn = 0; private scene = '';
  /** the shot for the next piece, or null to stay where the camera is */
  next(sc: Scene, c: Cue): string | null {
    const fresh = this.scene !== sc.id; if (fresh) { this.scene = sc.id; this.home = ''; this.held = 0; this.turn = 0; }
    const stay = sc.act === 'witnesses' ? 'witness' : sc.act === 'defence' || sc.act === 'accused' ? 'eichmann' : '';
    const f = c.voice.fig, home = f === null ? stay || 'room' : f === 'wechtenbruch' ? 'servatius' : SHOTS[f] ? f : 'room';
    if (fresh && home !== 'room' && c.from === 0) return this.to('room');
    if (stay && home !== stay && c.total < 240 && (this.home === stay || !this.home)) { if (this.now === 'room' || !this.now) { this.home = stay; return this.to(stay); } return null; }
    if (home !== this.home) { this.home = home; this.held = 0; return this.to(home); }
    if (c.len < 70) return null;
    this.held++; if (this.held % 5 === 4) { const l = LISTEN[sc.act].filter((x) => x !== home); return this.to(l[this.turn++ % l.length]); }
    return this.to(home);
  }
  /** the camera was somewhere else: go back to the speaker */
  back() { this.now = ''; this.home = ''; }
  private to(id: string) { if (this.now === id) return null; this.now = id; return id; }
}
