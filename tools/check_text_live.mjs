const base = 'https://sunwukongmonking.github.io/our-little-journey/';
const bust = '?x=' + Date.now();
const d = await (await fetch(base + 'data/trips.js' + bust, { signal: AbortSignal.timeout(20000) })).text();
console.log({
  signature: d.includes('signature: "土土土"'),
  oldMyXiaomin: d.includes('我的小敏'),
  oldSignoff: d.includes('永远爱你的'),
  plainXiaomin: d.includes('生日快乐，小敏。'),
  stillHasSignoffField: /signoff\s*:/.test(d),
});
const js = await (await fetch(base + 'assets/js/letter.js' + bust, { signal: AbortSignal.timeout(20000) })).text();
console.log({ letterJsNoSignoff: !js.includes('letter.signoff'), letterJsSignature: js.includes('letter.signature') });
