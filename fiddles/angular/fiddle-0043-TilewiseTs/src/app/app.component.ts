import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core';
import { mountTilewise } from './scene/mount';
import type { Scene } from './scene/mount';

/**
 * Angular only HOSTS the scene: mount it into a div once the view exists, dispose it when the component is destroyed, and keep one signal, `maxed`, so the
 * hint line hides while the panel is maximized. The game, the stage and the clock are framework-free (src/app/scene/). Styles are global (src/styles.css).
 */
@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <div #host class="tw-stage"></div>
    @if (!maxed()) {
      <div class="tw-hud">Tilewise · Drop · START, read the story, then PLAY · the row falls: PLAY early for a bonus, or wait for a better row · type or tap tiles · Enter plays · ◀ ▶ change page</div>
    }
  `,
})
export class AppComponent implements AfterViewInit, OnDestroy {
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;
  readonly maxed = signal(false);
  private scene?: Scene;

  ngAfterViewInit() { this.scene = mountTilewise(this.host.nativeElement, { onMaxedChange: (m) => this.maxed.set(m) }); }
  ngOnDestroy() { this.scene?.dispose(); }
}
