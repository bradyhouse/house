import { Component, HostListener, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { createEngine, handleKey, rackTiles, storyView, totalScore, wellRows } from './tilewise/engine';

/**
 * The engine is plain TypeScript. The whole "binding" is one signal that goes up when the engine changes; every `computed` reads it first, so the template
 * re-renders exactly when something changed. (The styles are global, in src/styles.css.)
 */
@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit, OnDestroy {
  readonly e = createEngine();
  private readonly tick = signal(0);
  private unsubscribe = this.e.subscribe(() => this.tick.set(this.e.version));

  readonly rows = computed(() => (this.tick(), wellRows(this.e)));
  readonly tiles = computed(() => (this.tick(), rackTiles(this.e)));
  readonly story = computed(() => (this.tick(), storyView(this.e)));
  readonly total = computed(() => (this.tick(), totalScore(this.e)));
  readonly game = computed(() => (this.tick(), this.e.session.game));
  readonly log = computed(() => (this.tick(), this.e.session.entries.slice(-6)));
  readonly briefing = computed(() => (this.tick(), this.e.briefing));
  readonly falling = computed(() => (this.tick(), this.e.drop.falling && !this.e.briefing));
  readonly progress = computed(() => (this.tick(), this.e.drop.progress * 100));
  readonly round = computed(() => (this.tick(), this.e.session.round));
  readonly buttons = ['play', 'undo', 'clear', 'shuffle', 'hint'] as const;

  ngOnInit() { this.e.start(); }
  ngOnDestroy() { this.e.stop(); this.unsubscribe(); }

  @HostListener('window:keydown', ['$event'])
  onKey(ev: KeyboardEvent) { if (handleKey(this.e, ev)) ev.preventDefault(); }

  tile(id: number) { this.e.session.act({ type: 'tile', id }); }
  button(name: (typeof this.buttons)[number]) { this.e.session.act({ type: 'btn', name }); }
  again() { this.e.session.submit(); }
  begin() { this.e.begin(); }
}
