import * as React from "react"

const TOAST_LIMIT = 1
const TOAST_REMOVE_DELAY = 1000000

type ToasterToast = any // simplified for brevity

const actionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
} as const

let count = 0

function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER
  return count.toString()
}

export function useToast() {
  const [toasts, setToasts] = React.useState<ToasterToast[]>([])

  const toast = React.useCallback(
    ({ ...props }: Omit<ToasterToast, "id">) => {
      const id = genId()

      setToasts((prev) => [{ id, ...props }, ...prev].slice(0, TOAST_LIMIT))

      return {
        id: id,
        dismiss: () => setToasts((prev) => prev.filter((t) => t.id !== id)),
        update: (props: ToasterToast) =>
          setToasts((prev) =>
            prev.map((t) => (t.id === id ? { ...t, ...props } : t))
          ),
      }
    },
    []
  )

  return {
    toasts,
    toast,
    dismiss: (toastId?: string) =>
      setToasts((prev) => prev.filter((t) => t.id !== toastId)),
  }
}
