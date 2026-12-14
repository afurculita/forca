import { translate } from '@/i18n/i18n'

// Forca fork: plain words for the browser command an agent runs, shown on its tab and page.
const ACTION_LABELS: Record<string, () => string> = {
  'browser.click': () => translate('fleet.agentDrive.action.click', 'clicking'),
  'browser.dblclick': () => translate('fleet.agentDrive.action.click', 'clicking'),
  'browser.mouseClick': () => translate('fleet.agentDrive.action.click', 'clicking'),
  'browser.mouseDown': () => translate('fleet.agentDrive.action.click', 'clicking'),
  'browser.mouseUp': () => translate('fleet.agentDrive.action.click', 'clicking'),
  'browser.check': () => translate('fleet.agentDrive.action.check', 'ticking a box'),
  'browser.select': () => translate('fleet.agentDrive.action.select', 'picking an option'),
  'browser.fill': () => translate('fleet.agentDrive.action.type', 'typing'),
  'browser.type': () => translate('fleet.agentDrive.action.type', 'typing'),
  'browser.keyboardInsertText': () => translate('fleet.agentDrive.action.type', 'typing'),
  'browser.keypress': () => translate('fleet.agentDrive.action.keypress', 'pressing a key'),
  'browser.clear': () => translate('fleet.agentDrive.action.clear', 'clearing a field'),
  'browser.goto': () => translate('fleet.agentDrive.action.goto', 'opening a page'),
  'browser.back': () => translate('fleet.agentDrive.action.back', 'going back'),
  'browser.forward': () => translate('fleet.agentDrive.action.forward', 'going forward'),
  'browser.reload': () => translate('fleet.agentDrive.action.reload', 'reloading'),
  'browser.snapshot': () => translate('fleet.agentDrive.action.read', 'reading the page'),
  'browser.get': () => translate('fleet.agentDrive.action.read', 'reading the page'),
  'browser.find': () => translate('fleet.agentDrive.action.find', 'looking for something'),
  'browser.is': () => translate('fleet.agentDrive.action.checkPage', 'checking the page'),
  'browser.screenshot': () =>
    translate('fleet.agentDrive.action.screenshot', 'taking a screenshot'),
  'browser.fullScreenshot': () =>
    translate('fleet.agentDrive.action.screenshot', 'taking a screenshot'),
  'browser.scroll': () => translate('fleet.agentDrive.action.scroll', 'scrolling'),
  'browser.scrollIntoView': () => translate('fleet.agentDrive.action.scroll', 'scrolling'),
  'browser.mouseWheel': () => translate('fleet.agentDrive.action.scroll', 'scrolling'),
  'browser.hover': () => translate('fleet.agentDrive.action.hover', 'pointing at something'),
  'browser.mouseMove': () => translate('fleet.agentDrive.action.hover', 'pointing at something'),
  'browser.drag': () => translate('fleet.agentDrive.action.drag', 'dragging'),
  'browser.upload': () => translate('fleet.agentDrive.action.upload', 'uploading a file'),
  'browser.dropFiles': () => translate('fleet.agentDrive.action.upload', 'uploading a file'),
  'browser.download': () => translate('fleet.agentDrive.action.download', 'downloading'),
  'browser.wait': () => translate('fleet.agentDrive.action.wait', 'waiting for the page'),
  'browser.eval': () => translate('fleet.agentDrive.action.script', 'running a script'),
  'browser.exec': () => translate('fleet.agentDrive.action.script', 'running a script'),
  'browser.dialogAccept': () => translate('fleet.agentDrive.action.dialog', 'answering a pop-up'),
  'browser.dialogDismiss': () => translate('fleet.agentDrive.action.dialog', 'answering a pop-up'),
  'browser.pdf': () => translate('fleet.agentDrive.action.pdf', 'saving a PDF')
}

/** What the agent is doing, in a few plain words; null for commands with no clear verb. */
export function agentActionLabel(method: string | undefined): string | null {
  if (!method) {
    return null
  }
  const label = ACTION_LABELS[method]
  if (label) {
    return label()
  }
  return method.startsWith('browser.')
    ? translate('fleet.agentDrive.action.working', 'working on the page')
    : null
}
