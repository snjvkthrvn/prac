// Extended course and narrow-screen checks. Run with Node 22+ and Chrome.
import assert from 'node:assert/strict';
import { withBrowser } from './browser.mjs';

// Run a batch in the page so a long lesson does not require a round trip
// through the debugging protocol for every single tile.
function walkCourse(lessons) {
  const press = action => {
    const b = $('#player [data-pl="' + action + '"]:enabled');
    if (!b) throw Error('No enabled ' + action + ' on ' + SES.queue[SES.i].t);
    b.click();
  };
  const type = (selector, value) => {
    const el = $('#player ' + selector);
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  let steps = 0;
  for (const lesson of lessons) {
    if (lesson.kind === 'lab') startPronLab();
    else if (lesson.kind === 'audit') startAudit();
    else if (lesson.kind === 'read') startRead(1);
    else startQuick(lesson);
    if (!SES) throw Error('Did not open ' + JSON.stringify(lesson));
    let count = 0;
    while (SES) {
      const e = SES.queue[SES.i];
      if (++count > 100) throw Error('Stuck on ' + e.t);
      steps++;
      for (const part of $$('#player .pl-top,#player .pl-body,#player .pl-foot')) {
        if (part.scrollWidth > part.clientWidth + 1) {
          throw Error('Overflow in ' + part.className + ' on ' + e.t + ' ' + (e.prompt || e.id || ''));
        }
      }
      if (SES.phase === 'fb') {
        if (!SES.result.ok) throw Error('Rejected expected answer on ' + e.t);
        press('continue');
        continue;
      }
      switch (e.t) {
        case 'pick':
          $('#player [data-pl=opt][data-i="' + e.ans + '"]').click();
          press('check');
          break;
        case 'build':
          for (const token of e.answers[0]) {
            const i = e.tiles.findIndex((x, j) => x === token && !SES.built.includes(j));
            $('#player [data-pl=tile][data-i="' + i + '"]').click();
          }
          press('check');
          break;
        case 'typeta':
          type('#plType', e.answerText);
          press('check');
          break;
        case 'study':
          if (e.fade !== 'full' && !e.open) {
            type('[data-wi]', 'A guess');
            press('wopen');
          } else press('continue');
          break;
        case 'attempt':
          if (!e.open) { type('#attIn', 'My reading'); press('ashow'); }
          else press('continue');
          break;
        case 'beats':
          if (e.checked) press('continue');
          else {
            for (let i = 0; i < e.beats; i++) press('tap');
            press('bcheck');
          }
          break;
        case 'record': press(e.rated ? 'atag' : 'rate'); break;
        case 'shadow': press('rate'); break;
        case 'aexplain':
          for (const k of ['fix','l1','flow']) $('#player [data-pl=arq][data-k="' + k + '"]').click();
          press('continue');
          break;
        case 'aresult':
        case 'summary': press('close'); break;
        default: press('continue');
      }
    }
  }
  return steps;
}

await withBrowser(async ({ js, go, size, send, wait }) => {
  await size(320, 640);
  await go('#sit');
  await js('prefs.auto=prefs.sfx=false; prefs.noListenUntil=Date.now()+600000');
  for (const [view, render, total] of [
    ['chapter','renderChapter(n)',133],
    ['kread','renderKuralPage(kuralAt(n))',1330],
    ['lesson','renderLesson(LESSONS[n-1])',24],
  ]) {
    for (let from = 1; from <= total; from += 100) {
      const last = Math.min(from + 99, total);
      const overflow = await js(`(() => {
        app.dataset.view='${view}';
        for (let n=${from};n<=${last};n++) {
          ${render};
          const root=document.documentElement;
          if (root.scrollWidth>root.clientWidth+1) return n;
        }
        return null;
      })()`);
      assert.equal(overflow, null, 'Page wider than viewport at ' + view + ' ' + overflow);
    }
    console.log('ok', total, { chapter: 'chapter', kread: 'couplet', lesson: 'worked lesson' }[view], 'pages at 320px');
  }
  await js('render(false)');
  const lessons = await js(`[...SOUND_LESSONS.map(s=>({kind:'sound',id:s.id})),...S2_SEQ,
    ...[42,60,500,788,1081].map(n=>({kind:'kural',n})),{kind:'read'},{kind:'lab'},{kind:'audit'}]`);
  let steps = 0;
  for (let i = 0; i < lessons.length; i += 5) {
    steps += await js(`(${walkCourse})(${JSON.stringify(lessons.slice(i, i + 5))})`);
  }
  assert.ok(await js('s1Done() && s2Done() && lastAudit()?.pass && validProgress(state)'));
  console.log('ok all 35 path lessons, independent study, reading, lab and audit in', steps, 'steps');
  await js('window.beforeCourseReload=true');
  await send('Page.reload');
  await wait('!window.beforeCourseReload && document.readyState==="complete" && !!document.querySelector("#sitH")');
  assert.ok(await js('s1Done() && s2Done() && lastAudit()?.pass && !unreadable'));
  console.log('ok completed path and audit survive reload');
});
console.log('COURSE PASS');
