export interface Handlers<T> {
  readonly add: (handler: (value: T) => void) => void
  readonly fire: (value: T) => void
}

/** A blog is no place to fail loudly at a visitor: log and carry on with what does work */
export function reportPluginError(message: string, ...cause: unknown[]): void {
  console.error(`bbg-next: ${message}`, ...cause)
}

/** Plugin callbacks of one kind, `what` naming it. One that throws is reported, and the rest still run */
export function createHandlers<T>(what: string): Handlers<T> {
  const added: ((value: T) => void)[] = []

  return {
    add: handler => void added.push(handler),
    fire: value => {
      for (const handler of added) {
        try {
          handler(value)
        } catch (cause) {
          reportPluginError(`a plugin failed while handling ${what}`, cause)
        }
      }
    },
  }
}
