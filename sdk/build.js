import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {validatePlugin} from './plugins.js';
import {macro} from './core.js';

const files = fs.readdirSync('extensions').sort();
assert(files.length > 0 && files.length <= 100);
fs.mkdirSync('dist', {recursive:true});
const entries = files.map(file=>{
  const raw = fs.readFileSync('extensions/'+file);
  assert(raw.length<=131072);
  const {description, example, ...manifest} = JSON.parse(raw);
  const item=validatePlugin(manifest);
  assert.deepEqual(item,manifest, 'Unknown fields or incomplete transformation');
  assert.equal(file,item.id+'.json');
  assert(/^community\.[a-z][a-z0-9.-]*$/.test(item.id));
  for(const s of [description,item.name,item.author]) assert(typeof s==='string' && s.trim() && s.length<=160 && !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(s));
  assert(typeof example.input==='string' && example.input.length<=4096);
  assert.equal(macro(example.input,item.steps),example.output,file);
  const data=JSON.stringify(item);
  fs.writeFileSync('dist/'+file,data);
  const {steps,...meta}=item;
  return {...meta,description,sha256:createHash('sha256').update(data).digest('hex')};
});
const revision=process.env.GITHUB_SHA||'0'.repeat(40);
fs.writeFileSync('catalog.json',JSON.stringify({format:1,revision,entries},null,2)+'\n');
console.log('Validated',entries.length,'extensions');
