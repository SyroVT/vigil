// Sets the version for a release: the one in package.json if it is new, otherwise one more than the newest release.
const { execFileSync: x } = require('child_process'), { compare } = require('../lib/update');
const next = (mine, tags) => { const base = mine.replace(/-.*/, ''), top = tags.filter(t => /^v\d+\.\d+\.\d+$/.test(t)).map(t => t.slice(1)).sort(compare).pop(); return !top || compare(base, top) > 0 ? base : top.replace(/\d+$/, n => +n + 1); };
module.exports = { next };
if (require.main === module) {
  const mine = require('../package.json').version, v = next(mine, x('git', ['tag']).toString().split('\n')); console.log('Version', v);
  if (v !== mine) x('npm', ['version', v, '--no-git-tag-version'], { stdio: 'inherit' });
}
