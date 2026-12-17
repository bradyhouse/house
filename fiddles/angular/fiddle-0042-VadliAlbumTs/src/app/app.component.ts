import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core'
import { VadliComponent, type VadliItem } from '@hetalhouse/vadli-angular'

// The photos: a JSON feed, the same file the ImageCloud fiddle draws. `feed` is just a URL; Vadli fetches it and resolves the
// relative picture addresses against it.
const FEED = 'https://bradyhouse.github.io/fiddles/f/svg/fiddle-0027-ImageCloud/photo-album.json'

@Component({
  selector: 'app-root',
  imports: [VadliComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  // Structural: `options` is a computed signal, so it keeps its identity until `tiles` changes. A new object here makes the
  // control start over; keeping it stable is how you avoid restarting it on every change detection.
  readonly tiles = signal(48)
  readonly options = computed(() => ({ feed: FEED, maxTiles: this.tiles(), speed: 0.6 }))

  // Live inputs: change them and the running control follows, with no restart.
  readonly title = signal('Vadli - Hello World')
  readonly view = signal<'cloud' | 'sheet'>('cloud')
  readonly showFooter = signal(true)
  readonly header = computed(() => ({ title: this.title() }))
  readonly footer = computed(() => (this.showFooter() ? { links: [{ label: 'Vadli on GitHub', href: 'https://github.com/hetalhouse/vadli' }] } : null))

  // What the control reports back through its outputs.
  readonly created = signal(0)
  readonly picks = signal<string[]>([])
  readonly log = signal<string[]>([])

  // A viewChild gives the component, and `vadli()` on it the running control, for the things you want to *do*.
  readonly album = viewChild.required(VadliComponent)

  say(line: string) {
    this.log.update((l) => [line, ...l].slice(0, 5))
  }
  onReady(items: VadliItem[]) {
    this.created.update((n) => n + 1)
    this.say(`ready: ${items.length} photos`)
  }
  pick3() {
    const v = this.album().vadli()
    v?.items.slice(0, 3).forEach((i) => v.select(i.id))
  }
  clearPicks() {
    this.album().vadli()?.clearSelection()
  }
  openFirst() {
    const v = this.album().vadli()
    if (v?.items[0]) void v.expand(v.items[0].id)
  }
  inputValue(e: Event) {
    return (e.target as HTMLInputElement).value
  }
}
