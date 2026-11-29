const endpoint = 'https://db-ro.re8ch.com/identity/rest/v1/rpc/public_agent_presence';
const fallback = [
  ['centurion-aurora','Aurora','Coordinator'],['centurion-pulsar','Pulsar','Research'],
  ['centurion-quasar','Quasar','Planning'],['centurion-nebula','Nebula','Implementation'],
  ['centurion-magnetar','Magnetar','Review'],['centurion-supernova','Supernova','Testing'],
  ['centurion-eclipse','Eclipse','Security'],['centurion-redshift','Redshift','Release'],
  ['centurion-solaris','Solaris','Operations'],['centurion-zenith','Zenith','Reporting']
].map(([agent_ref,display_name,role_title])=>({agent_ref,display_name,role_title,state:'offline',activity_category:'none',sandbox_state:'unknown'}));

const $ = id => document.getElementById(id);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[character]);
const relative = value => {
  if (!value) return 'no heartbeat';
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

function render(agents,live,error){
  $('agents').innerHTML = agents.map((agent,index)=>{
    const link=safeLink(agent.public_work_url)||safeLink(agent.public_status_url);
    return `<article class="card" style="--glow:${agent.state==='working'?'#176c52':'#263f51'};animation-delay:${index*25}ms">
      <div class="card-head"><div><div class="name">${escapeHtml(agent.display_name)}</div><div class="role">${escapeHtml(agent.role_title)}</div></div><span class="pill ${escapeHtml(agent.state)}">${escapeHtml(agent.state)}</span></div>
      <div class="activity">${agent.activity_category==='none'?'Standing by':escapeHtml(agent.activity_category)}</div>
      <div class="meta"><span>Sandbox: ${escapeHtml(agent.sandbox_state)}</span><span>${relative(agent.heartbeat_at)}</span></div>
      ${link?`<p><a href="${escapeHtml(link)}" rel="noreferrer">View public work</a></p>`:''}
    </article>`;
  }).join('');
  const active=agents.filter(a=>['idle','working','waiting'].includes(a.state)).length;
  $('online-count').textContent=live?active:'—'; $('working-count').textContent=live?agents.filter(a=>a.state==='working').length:'—';
  $('sandbox-count').textContent=live?agents.filter(a=>a.sandbox_state==='running').length:'—'; $('updated-at').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  $('system-dot').className=`dot ${live?'live':'failed'}`; $('system-label').textContent=live?'Presence plane live':'Presence plane unavailable';
  $('system-detail').textContent=live?`${agents.length} public identities received`:error||'Showing safe offline roster';
}

async function refresh(){
  $('refresh').disabled=true;
  try{
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store'});
    if(!response.ok) throw new Error(`API ${response.status}`);
    const data=await response.json(); if(!Array.isArray(data)) throw new Error('Unexpected public schema');
    render(data,true);
  }catch(error){ render(fallback,false,error.message); }
  finally{$('refresh').disabled=false;}
}
$('refresh').addEventListener('click',refresh); refresh(); setInterval(refresh,30000);
