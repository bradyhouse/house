import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core'
import { sampleItems } from '@hetalhouse/vadli'
import { VadliComponent, type VadliItem } from '@hetalhouse/vadli-angular'

@Component({
  selector: 'app-root',
  imports: [VadliComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  // Structural: `options` is a computed signal, so it keeps its identity until the photo count changes. A new object
  // here makes the control start over; keeping it stable is how you avoid restarting it on every change detection.
  readonly count = signal(40)
  readonly options = computed(() => ({ items: sampleItems(this.count()), speed: 0.6 }))

  // Live inputs: change them and the running control follows, with no restart.
  readonly title = signal("Hetal & Brady's Wedding")
  readonly view = signal<'cloud' | 'sheet'>('cloud')
  readonly showFooter = signal(true)
  readonly header = computed(() => ({ title: this.title(), subtitle: 'Saturday, September 19, 2026 · Asheville, North Carolina' }))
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
    this.options().items.slice(0, 3).forEach((i) => v?.select(i.id))
  }
  clearPicks() {
    this.album().vadli()?.clearSelection()
  }
  openFirst() {
    void this.album().vadli()?.expand(this.options().items[0].id)
  }
  inputValue(e: Event) {
    return (e.target as HTMLInputElement).value
  }
}
