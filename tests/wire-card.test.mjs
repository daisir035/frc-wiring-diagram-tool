import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const noop = () => {};

test('a selected wire shows only its ends and gauge until more is asked for', async () => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
  try {
    const { default: WirePropertiesPanel } = await server.ssrLoadModule('/src/components/WirePropertiesPanel.tsx');
    const port = (type) => ({ id: 'p', label: 'P1', type, x: 0, y: 0.5 });
    const render = (type, wire, allowed) => {
      const def = { id: 'd', name: 'Board', w: 100, h: 60, ports: [port(type)] };
      return renderToStaticMarkup(createElement(WirePropertiesPanel, {
        wire: { id: 'w', a: { uid: 'one', portId: 'p' }, b: { uid: 'two', portId: 'p' }, color: '#dc2626', ...wire },
        parts: ['one', 'two'].map((uid) => ({ uid, partId: 'd', x: 0, y: 0, rot: 0 })), partDefs: new Map([['d', def]]),
        rule: { id: 'r', label: 'Rule', allowed, recommended: allowed[0], note: 'Note' }, inlineKinds: ['solder'],
        onChange: noop, onRoutingStyleChange: noop, onPlaceInline: noop, onWaypointTerminalChange: noop, onClose: noop,
      }));
    };
    const selects = (html) => (html.match(/<select/g) ?? []).length;

    const power = render('pwr+', { awg: 12 }, [10, 12]);
    assert.match(power, /Board #1/);
    assert.match(power, /Board #2/, 'identical parts are told apart');
    assert.equal(selects(power), 1, 'gauge is the only control');
    assert.doesNotMatch(power, /role="alert"|走线|插入/);

    assert.match(render('pwr+', { awg: 18 }, [10, 12]), /role="alert">此回路最细 12 AWG/, 'a gauge that breaks the rule says what is allowed');
    assert.equal(selects(render('ethernet', {}, [])), 0, 'data cables have no gauge');
    const tube = render('air', {}, []);
    assert.match(tube, /管径[\s\S]*压力侧/);
    assert.equal(selects(tube), 2);
  } finally {
    await server.close();
  }
});
