const endpoint = 'https://re8ch-agent-town-presence.realharryscissors.workers.dev/v1/presence';
const snapshot = 'https://gist.githubusercontent.com/Woomou/ba59b8e8d407837b253f368a864b0b45/raw/agent-town-status.json';
const fallback = [
  ['centurion-aurora','Aurora','Coordinator'],['centurion-pulsar','Pulsar','Research'],
  ['centurion-quasar','Quasar','Planning'],['centurion-nebula','Nebula','Implementation'],
  ['centurion-magnetar','Magnetar','Review'],['centurion-supernova','Supernova','Testing'],
  ['centurion-eclipse','Eclipse','Security'],['centurion-redshift','Redshift','Release'],
  ['centurion-solaris','Solaris','Operations'],['centurion-zenith','Zenith','Reporting']
].map(([agent_ref,display_name,role_title])=>({agent_ref,display_name,role_title,state:'unknown',activity_category:'none',sandbox_state:'unknown'}));

const $ = id => document.getElementById(id);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[character]);
const relative = value => {
  if (!Number.isFinite(Date.parse(value))) return 'no heartbeat';
  const seconds = Math.max(0,Math.round((Date.now()-new Date(value).getTime())/1000));
  if(seconds<60) return `${seconds}s ago`;
  if(seconds<3600) return `${Math.floor(seconds/60)}m ago`;
  return `${Math.floor(seconds/3600)}h ago`;
};
const safeLink = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'github.com' ? url.href : null;
  } catch { return null; }
};

function render(rows,live,error,cached=false){
  const byRef=new Map(rows.filter(Boolean).map(row=>[row.agent_ref,row]));
  const agents=fallback.map(identity=>{
    const row=byRef.get(identity.agent_ref);
    if(!row || !live) return {...identity,heartbeat_at:row?.heartbeat_at};
    return {...row,display_name:identity.display_name,role_title:identity.role_title};
  });
  $('agents').innerHTML = agents.map((agent,index)=>{
    const link=safeLink(agent.public_work_url)||safeLink(agent.public_status_url);
    return `<article id="${agent.agent_ref}" class="card" style="--glow:${agent.state==='working'?'#176c52':'#263f51'};animation-delay:${index*25}ms">
      <div class="card-head"><div><div class="name">${escapeHtml(agent.display_name)}</div><div class="role">${escapeHtml(agent.role_title)}</div></div><span class="pill ${escapeHtml(agent.state)}">${escapeHtml(agent.state)}</span></div>
      <div class="activity">${agent.activity_category==='none'?'—':escapeHtml(agent.activity_category)}</div>
      <div class="meta"><span>Sandbox: ${escapeHtml(agent.sandbox_state)}</span><span>${relative(agent.heartbeat_at)}</span></div>
      ${link?`<p><a href="${escapeHtml(link)}" rel="noreferrer">View public work</a></p>`:''}
    </article>`;
  }).join('');
  const active=agents.filter(a=>['idle','working','waiting'].includes(a.state)).length;
  const available=live && agents.every(a=>a.state && a.state!=='unknown');
  $('online-count').textContent=available?active:'—'; $('working-count').textContent=available?agents.filter(a=>a.state==='working').length:'—';
  $('sandbox-count').textContent=available?agents.filter(a=>a.sandbox_state==='running').length:'—'; $('updated-at').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  $('system-dot').className='dot '+(available?'live':live||cached?'checking':'failed');
  $('system-label').textContent=available?'Public presence connected':live?'Partial coverage':'Live status unavailable';
  $('system-detail').textContent=available?'Public leases and GitHub activity':cached?'Showing cached heartbeat times only':error||'Missing states are unknown';
}

async function refresh(){
  if($('refresh').disabled) return;
  $('refresh').disabled=true;
  try{
    const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!response.ok) throw new Error(`API ${response.status}`);
    const data=await response.json(); if(!Array.isArray(data)) throw new Error('Unexpected public schema');
    render(data,true);
  }catch(error){
    try {
      const response=await fetch(snapshot,{cache:'no-store',signal:AbortSignal.timeout(8000)});
      if(!response.ok) throw new Error(`Snapshot ${response.status}`);
      const data=await response.json(); if(!Array.isArray(data)) throw new Error('Unexpected snapshot schema');
      render(data,false,error.message,true);
    } catch { render(fallback,false,error.message); }
  }
  finally{$('refresh').disabled=false;}
}
render([],false,'Checking public presence…');
document.getElementById(location.hash.slice(1))?.scrollIntoView();
$('refresh').addEventListener('click',refresh); refresh(); setInterval(refresh,30000);
