// Generous against the 160ms exit, as a background tab can stall the transition's end
const exitTimeoutMs = 260

let topLayerExit: boolean | undefined

/** Firefox parses `allow-discrete` yet still drops `display` at once, so only a probe tells */
function transitionsDisplay(): boolean {
  if (!CSS.supports('transition-behavior', 'allow-discrete')) return false

  const probe = document.createElement('div')
  // Shorthand drops cleanly when unsupported, and `!important` outlasts reduced-motion resets
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.append(probe)
  probe.getBoundingClientRect()
  probe.style.display = 'none'
  const held = getComputedStyle(probe).display === 'block'
  probe.remove()

  return held
}

function supportsTopLayerExit(): boolean {
  topLayerExit ??= CSS.supports('overlay', 'auto') && transitionsDisplay()

  return topLayerExit
}

async function closeAfter(dialog: HTMLDialogElement, animations: readonly Animation[]): Promise<void> {
  await Promise.race([
    Promise.allSettled(animations.map(async animation => animation.finished)),
    new Promise(resolve => setTimeout(resolve, exitTimeoutMs)),
  ])
  // Opened again meanwhile
  if (!dialog.hasAttribute('data-closing')) return

  dialog.removeAttribute('data-closing')
  dialog.close()
}

/** Closes `dialog`, holding it in the top layer through its exit transition where the browser can't on its own */
export function closeDialog(dialog: HTMLDialogElement): void {
  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return

    dialog.toggleAttribute('data-closing', true)
    const animations = dialog.getAnimations({ subtree: true })
    if (animations.length > 0) {
      void closeAfter(dialog, animations)
      return
    }
    dialog.removeAttribute('data-closing')
  }

  dialog.close()
}

function outside(dialog: HTMLDialogElement, event: PointerEvent): boolean {
  const box = dialog.getBoundingClientRect()

  return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
}

/** Routes `Esc` through {@link closeDialog}, and closes on a press outside where `closedby` is unknown */
export function wireDismiss(dialog: HTMLDialogElement): void {
  dialog.addEventListener('cancel', event => {
    if (supportsTopLayerExit()) return

    event.preventDefault()
    closeDialog(dialog)
  })

  if ('closedBy' in HTMLDialogElement.prototype) return

  // Both ends outside, so a selection dragged out of the input onto the backdrop keeps it open
  let pressedOutside = false
  dialog.addEventListener('pointerdown', event => {
    pressedOutside = outside(dialog, event)
  })
  dialog.addEventListener('pointerup', event => {
    if (pressedOutside && outside(dialog, event)) closeDialog(dialog)
    pressedOutside = false
  })
}
