const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const manifest = require('../extension/manifest.json');

test('English and Swedish store titles and summaries fit Chrome’s limits', () => {
  assert.equal(manifest.default_locale,'en');
  for(const locale of ['en','sv']){
    const file=join(__dirname,'../extension/_locales',locale,'messages.json');
    const strings=JSON.parse(readFileSync(file,'utf8'));
    for(const [field,limit] of [['name',75],['description',132]]){
      const key=/^__MSG_(\w+)__$/.exec(manifest[field])[1];
      const text=strings[key].message;
      assert.match(text,/Esplay/);
      assert.ok(text.length<=limit);
    }
  }
});
