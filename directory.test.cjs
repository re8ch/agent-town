const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const read=path=>require('node:fs').readFileSync(path,'utf8');
const nodes={};
const ctx=vm.createContext({URL,location:{hash:''},document:{getElementById(id){
  if(!id) return null;
  return nodes[id]??={addEventListener(){}};
}}});
vm.runInContext(read('site/app.js').split(" $('refresh').addEventListener".trim())[0],ctx);
const roster=vm.runInNewContext(read('worker/src/index.js').split('const STATES')[0]+'AGENTS');
test('each public agent has a badge and card',()=>{
  for(const [ref,name,role] of roster){
    assert.ok(read('README.md').includes(name+'-'+role+'-'));
    assert.ok(read('README.md').includes('/#'+ref+')'));
    assert.ok(nodes.agents.innerHTML.includes('id="'+ref+'"'));
  }
});
test('private sessions and duplicates never inflate live totals',()=>{
  const rows=roster.map(([agent_ref])=>({agent_ref,state:'working'}));
  ctx.render([...rows,rows[0],{agent_ref:'private',display_name:'private',state:'working'}],true);
  assert.equal(nodes['working-count'].textContent,roster.length);
  assert.doesNotMatch(nodes.agents.innerHTML,/private/);
  for(const [data,live] of [[rows,false],[rows.slice(1),true],[[],false]]){
    ctx.render(data,live,'',!live);
    assert.equal(nodes['online-count'].textContent,'—');
    assert.match(nodes.agents.innerHTML,/unknown/);
  }
});
