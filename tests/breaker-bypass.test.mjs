import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('only a battery positive lead that skips the 120A breaker is flagged', async () => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
  try {
    const { breakerBypass } = await server.ssrLoadModule('/src/lib/wiring.ts');
    const parts = ['battery12v', 'breaker120', 'pdh'].map((partId) => ({ uid: partId, partId, x: 0, y: 0, rot: 0 }));
    const wire = (id, a, portA, b, portB) => ({ id, a: { uid: a, portId: portA }, b: { uid: b, portId: portB }, color: '#dc2626' });
    const correct = [wire('main', 'battery12v', 'positive', 'breaker120', 'bat'), wire('return', 'battery12v', 'negative', 'pdh', 'batt-')];
    assert.equal(breakerBypass(correct, parts), undefined);
    assert.equal(breakerBypass([...correct, wire('direct', 'battery12v', 'positive', 'pdh', 'batt+')], parts)?.id, 'direct');
    assert.equal(breakerBypass([wire('reversed', 'pdh', 'batt+', 'battery12v', 'positive')], parts)?.id, 'reversed');
  } finally {
    await server.close();
  }
});
