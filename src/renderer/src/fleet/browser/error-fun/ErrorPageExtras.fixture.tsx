import { defineFixture } from '../../../component-fixtures/component-fixture'
import { BrowserLoadFailureOverlay } from '@/components/browser-pane/navigate/browser-load-failure-overlay'
import { ErrorPageExtras } from './ErrorPageExtras'

const dnsError = {
  code: -105,
  description: 'ERR_NAME_NOT_RESOLVED',
  validatedUrl: 'https://nosuchsite-forca.wikipedia.org/'
}

function Page(): React.JSX.Element {
  return (
    <div className="relative h-[760px]">
      <BrowserLoadFailureOverlay
        loadError={dnsError}
        onRetry={() => undefined}
        route={{ routed: false }}
        fleetSlot={
          <ErrorPageExtras loadError={dnsError} browserPageId="fixture" sshRouted={false} />
        }
      />
    </div>
  )
}

function clickButton(frame: HTMLElement, text: string): void {
  const button = [...frame.querySelectorAll('button')].find((b) => b.textContent?.includes(text))
  button?.click()
}

export const dns = defineFixture({ width: 720, render: () => <Page /> })

export const debugOpen = defineFixture({
  width: 720,
  render: () => <Page />,
  interact: (frame) => clickButton(frame, 'Debug details')
})

export const gameOpen = defineFixture({
  width: 720,
  render: () => <Page />,
  interact: async (frame) => {
    clickButton(frame, 'Play while you wait')
    await new Promise((resolve) => setTimeout(resolve, 50))
    frame.querySelector('canvas')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 2500))
  }
})
