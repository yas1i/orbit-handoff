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
async function verify() {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
  click('compare')
  await settle()
  assert.equal(d.querySelectorAll('#work table tbody tr').length, 36)
  select(6)
  click('demo')
  await settle()
  click('check')
  await settle()
  assert.match($('report').textContent, /Fixture passed/)
  $('field1').value = $('field0').value
  click('check')
  await settle()
  assert.match($('report').textContent, /distinct/)
  $('input').value = '['
  click('parse')
  await settle()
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
  assert.equal(w.localStorage.length, 0)
  w.localStorage.setItem('orbit.community.runs.v2', 'legacy')
  w.confirm = () => true
  click('erase')
  assert.equal(w.localStorage.length, 0)
  assert.equal($('count').textContent, '0 of 7 passed')
  assert.deepEqual(errors, [])
  const bench = $('verify')
  assert.match(bench.textContent, /Wrong lot/)
  for (const [i, label] of ['REVIEW', 'REVIEW', 'MATCH', 'MATCH'].entries()) {
    bench.querySelectorAll('.choices button')[i].click()
    await settle()
    assert.equal(bench.querySelector('.verdict .mono').textContent, label)
    assert.match(bench.querySelector('h2').textContent, label === 'MATCH' ? /Records agree/ : /Do not count yet/)
    assert.equal(bench.querySelectorAll('.choices [aria-pressed=true]').length, 1)
    assert.equal(bench.querySelectorAll('.flagged').length, i === 0 ? 1 : 0)
  }
  const lab = $('community')
  const tap = async (label) => {
    ;[...lab.querySelectorAll('button')].find((b) => b.textContent === label).click()
    await settle()
  }
  await tap('Wait')
  assert.match(lab.textContent, /Round rule · hold open/)
  await tap('+ Authorised QA release')
  assert.ok(lab.querySelector('input').value.endsWith('#round1-HDISR'))
  assert.ok(!lab.querySelector('[role=status]'))
  w.location.hash = '#round1-HDISR'
  await settle()
  await tap('Count receipt')
  assert.match(lab.textContent, /Round rule · Count receipt/)
  w.location.hash = '#round1-DDX'
  await settle()
  assert.match(lab.textContent, /Invalid replay/)
  assert.deepEqual(errors, [])
  console.log('PASS community voting, editing, replay and invalid link')
  dom.window.close()
}
verify().catch((error) => {
  console.error(error)
  process.exitCode = 1
  dom.window.close()
})
