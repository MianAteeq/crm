import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TikTokBusinessStatus from '../src/pages/social/TikTokBusinessStatus';

test('TikTok Business test setup shows each product as pending without any connection action', () => {
  const markup = renderToStaticMarkup(createElement(TikTokBusinessStatus));
  assert.match(markup, /Test setup/);
  assert.match(markup, /Business Messaging/);
  assert.match(markup, /Lead Generation/);
  assert.equal(markup.match(/Pending TikTok approval/g)?.length, 2);
  assert.doesNotMatch(markup, /<button|<form|Test event received|Connected/);
});

test('the inbox and lead screens can show only their own pending product', () => {
  const inbox = renderToStaticMarkup(createElement(TikTokBusinessStatus, { product: 'messaging' }));
  const leads = renderToStaticMarkup(createElement(TikTokBusinessStatus, { product: 'leads' }));
  assert.match(inbox, /Business Messaging/);
  assert.doesNotMatch(inbox, /Lead Generation/);
  assert.match(leads, /Lead Generation/);
  assert.doesNotMatch(leads, /Business Messaging/);
});
