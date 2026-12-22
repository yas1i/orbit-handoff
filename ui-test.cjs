const { JSDOM, VirtualConsole } = require('jsdom'),
  assert = require('node:assert/strict')
const errors = [],
  vc = new VirtualConsole()
vc.on('jsdomError', (e) => errors.push(e.message))
const dom = new JSDOM(require('fs').readFileSync('index.html', 'utf8'), {
  url: 'https://example.org',
  runScripts: 'dangerously',
  virtualConsole: vc,
})
const w = dom.window,
  d = w.document,
  $ = (id) => d.getElementById(id),
  click = (id) => $(id).click(),
  select = (n) => d.querySelector('[data-case="' + n + '"]').click()
assert.deepEqual(errors, [])
for (const id of [0, 1, 2, 4]) {
  select(id)
  for (let j = 0; j < [10, 6, 7, 0, 11][id]; j++) {
    const choice = w.eval('question().correct')
    const b = [...$('options').children].find((b) => b.textContent === choice)
    assert.ok(b)
    b.click()
    assert.deepEqual(errors, [])
    click('next')
  }
}
select(3)
for (const m of [
  'B',
  'Wait',
  'A',
  'Wait',
  'Wait',
  'Wait',
  'Wait',
  'B',
  'Wait',
  'Wait',
  'A',
  'Wait',
  'B',
  'Wait',
]) {
  d.querySelector('[data-action="' + m + '"]').click()
}
assert.match($('work').textContent, /Passed/)
select(5)
click('jump')
click('finish')
assert.match($('verdict').textContent, /Retry/)
for (let [id, value] of [
  ['bots', '2'],
  ['rate', '2'],
  ['maint', 'Preventive'],
]) {
  $(id).value = value
  $(id).onchange()
}
click('finish')
assert.match($('verdict').textContent, /Passed/)
select(6)
click('demo')
click('check')
assert.match($('report').textContent, /Fixture passed/)
$('field1').value = $('field0').value
click('check')
assert.match($('report').textContent, /distinct/)
$('input').value = '['
click('parse')
assert.match($('report').textContent, /valid JSON/)
assert.equal($('count').textContent, '7 of 7 passed')
assert.deepEqual(errors, [])
console.log('PASS all 7 activities, shift retry, duplicate field and malformed input')
for (const button of d.querySelectorAll('[data-paper]')) {
  button.click()
  assert.equal(w.location.hash, '#' + button.dataset.paper)
}
assert.deepEqual(errors, [])
console.log('PASS research navigation')
dom.window.close()
