import * as React from "react"
import { format } from "date-fns"

export function formatCurrency(amount: number, currency: string = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(dateString: string) {
  return format(new Date(dateString), "MMM d, yyyy")
}
