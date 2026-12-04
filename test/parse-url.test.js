const test = require('node:test');
const assert = require('node:assert/strict');
const { parseYouTubeInput: p } = require('../parse-url.js');

const W = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

test('bare ID', () => assert.equal(p('dQw4w9WgXcQ').url, W));
test('bare ID with whitespace/quotes', () => assert.equal(p('  "dQw4w9WgXcQ"\n').url, W));
test('full watch URL', () => assert.equal(p(W).url, W));
test('no scheme', () => assert.equal(p('youtube.com/watch?v=dQw4w9WgXcQ').url, W));
test('www, no scheme', () => assert.equal(p('www.youtube.com/watch?v=dQw4w9WgXcQ').url, W));
test('http upgraded', () => assert.equal(p('http://youtube.com/watch?v=dQw4w9WgXcQ').url, W));
test('mobile host', () => assert.equal(p('https://m.youtube.com/watch?v=dQw4w9WgXcQ').url, W));
test('tracking params dropped, t kept', () =>
  assert.equal(p('https://www.youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=30s&si=abc&pp=xyz').url, W + '&t=30s'));
test('list + index kept', () =>
  assert.equal(p('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123&index=4').url, W + '&list=PL123&index=4'));
test('youtu.be with si and t', () => assert.equal(p('https://youtu.be/dQw4w9WgXcQ?si=XYZ&t=42').url, W + '&t=42'));
test('youtu.be no scheme', () => assert.equal(p('youtu.be/dQw4w9WgXcQ').url, W));
test('shorts', () => assert.equal(p('https://www.youtube.com/shorts/dQw4w9WgXcQ?feature=share').url, W));
test('embed with start', () => assert.equal(p('https://www.youtube.com/embed/dQw4w9WgXcQ?start=90').url, W + '&t=90'));
test('live', () => assert.equal(p('youtube.com/live/dQw4w9WgXcQ').url, W));
test('hash timestamp', () => assert.equal(p('https://youtu.be/dQw4w9WgXcQ#t=1m5s').url, W + '&t=1m5s'));
test('playlist only', () => assert.equal(p('https://www.youtube.com/playlist?list=PL123').kind, 'playlist'));
test('missing ID: /watch', () => assert.match(p('https://www.youtube.com/watch').error, /^Missing video ID/));
test('missing ID: /watch?', () => assert.match(p('youtube.com/watch?').error, /^Missing video ID/));
test('missing ID: bare domain', () => assert.match(p('youtube.com').error, /^Missing video ID/));
test('bad ID', () => assert.match(p('https://www.youtube.com/watch?v=abc').error, /isn't a valid video ID/));
test('not YouTube', () => assert.match(p('https://vimeo.com/123').error, /isn't a YouTube address/));
test('empty', () => assert.match(p('   ').error, /Paste a YouTube link/));
