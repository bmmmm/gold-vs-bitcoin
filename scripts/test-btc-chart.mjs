#!/usr/bin/env node
// The bitcoin chart starts at 2026, so its halving steps must not depend on
// the day the page is opened. Runs the page script against a stub DOM.
// Usage: node scripts/test-btc-chart.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];

function btcLine(today) {
  const elements = new Map();
  const element = () => {
    const children = new Map();
    return {
      style: {}, innerHTML: '', textContent: '',
      setAttribute() {}, addEventListener() {},
      querySelector(q) {
        if (!children.has(q)) children.set(q, element());
        return children.get(q);
      },
      get parentElement() { return element(); },
    };
  };
  const byId = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const now = Date.parse(today);
  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  vm.runInNewContext(script, {
    Date: FakeDate,
    document: { getElementById: byId, documentElement: {} },
    getComputedStyle: () => ({ getPropertyValue: () => '#000' }),
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame() {},
    setInterval() {},
  });
  const points = byId('chart-btc').querySelector('svg').innerHTML.match(/<polyline points="([^"]+)"/);
  assert.ok(points, 'bitcoin chart drew no line');
  return points[1];
}

const before2028 = btcLine('2026-12-01');
for (const today of ['2029-01-01', '2033-01-01']) {
  assert.equal(btcLine(today), before2028, `chart opened on ${today} differs from 2026`);
}
console.log('ok   bitcoin chart keeps every halving step since 2026');
