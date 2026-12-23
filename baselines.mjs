// WAJD Orbit · MIT licensed
// What a short site query could do: join on the order, take the latest scan and
// the latest QA status by timestamp, and ignore everything else.
export function latestStatus({ order, events }) {
  const pick = (source) =>
    events
      .filter(
        (e) =>
          e.source === source &&
          e.transfer === order.transfer &&
          e.lot === order.lot &&
          e.bay === order.bay &&
          e.time >= order.start &&
          e.time <= order.end,
      )
      .sort((a, b) => a.time - b.time)
  const delivered = pick('fleet')[0]
  const scan = pick('station').at(-1)
  return Boolean(delivered && scan && scan.time > delivered.time && pick('qa').at(-1)?.status === 'release')
}
