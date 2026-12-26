import { Fragment } from 'react'

const LATIN = /([A-Za-z](?:[A-Za-z0-9.&' -]*[A-Za-z0-9])?)/

/** Hebrew text with English names inside: each Latin run is isolated so punctuation stays in place. */
export function Bidi({ children }: { children: string }) {
  return children.split(LATIN).map((part, i) => (i % 2 ? <bdi key={i}>{part}</bdi> : <Fragment key={i}>{part}</Fragment>))
}
