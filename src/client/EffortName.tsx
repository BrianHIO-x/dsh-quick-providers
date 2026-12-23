/** Directional two-layer level-name transition, following the upstream effort picker. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function EffortName({ name, index, apex }: { name: string; index: number; apex: boolean }): JSX.Element {
  const last = useRef({ name, index })
  const [outgoing, setOutgoing] = useState<{ name: string; direction: number } | null>(null)
  useLayoutEffect(() => {
    const previous = last.current
    last.current = { name, index }
    if (previous.name !== name) setOutgoing({ name: previous.name, direction: index >= previous.index ? 1 : -1 })
  }, [name, index])
  useEffect(() => {
    if (outgoing === null) return
    const timer = setTimeout(() => { setOutgoing(null) }, 220)
    return () => { clearTimeout(timer) }
  }, [outgoing])
  return (
    <span className="dsh-qp-effort-value"
      data-apex={apex ? 'true' : undefined}
      data-previous={outgoing?.name}
      data-direction={outgoing?.direction === -1 ? 'down' : 'up'}
      data-swapping={outgoing === null ? undefined : 'true'}>
      <span key={index + ':' + name} className="dsh-qp-effort-name">{name}</span>
    </span>
  )
}
