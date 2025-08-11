// line-based LCS diff with animations, stats, download
function lcsDiff(aLines, bLines){
  const n=aLines.length, m=bLines.length;
  const dp = Array(n+1).fill(null).map(()=>Array(m+1).fill(0));
  for(let i=n-1;i>=0;--i) for(let j=m-1;j>=0;--j){
    if(aLines[i]===bLines[j]) dp[i][j]=dp[i+1][j+1]+1;
    else dp[i][j]=Math.max(dp[i+1][j], dp[i][j+1]);
  }
  const ops=[]; let i=0,j=0;
  while(i<n && j<m){
    if(aLines[i]===bLines[j]){ ops.push({type:'equal', a:aLines[i], b:bLines[j]}); i++; j++; }
    else if(dp[i+1][j] >= dp[i][j+1]){ ops.push({type:'remove', a:aLines[i]}); i++; }
    else { ops.push({type:'add', b:bLines[j]}); j++; }
  }
  while(i<n){ ops.push({type:'remove', a:aLines[i]}); i++; }
  while(j<m){ ops.push({type:'add', b:bLines[j]}); j++; }
  return ops;
}
function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function render(baseline, current){
  const a = baseline.split(/\r?\n/); const b = current.split(/\r?\n/);
  const ops = lcsDiff(a,b);
  const left = []; const right = [];
  let lnL=1, lnR=1;
  let added=0, removed=0, equal=0;
  ops.forEach(op=>{
    if(op.type==='equal'){
      left.push({ln:lnL++, html:esc(op.a), cls:'equal'});
      right.push({ln:lnR++, html:esc(op.b), cls:'equal'});
      equal++;
    } else if(op.type==='remove'){
      left.push({ln:lnL++, html:esc(op.a), cls:'removed'});
      right.push({ln:'', html:'', cls:'equal'});
      removed++;
    } else {
      left.push({ln:'', html:'', cls:'equal'});
      right.push({ln:lnR++, html:esc(op.b), cls:'added'});
      added++;
    }
  });
  const leftEl = document.getElementById('left'), rightEl = document.getElementById('right');
  leftEl.innerHTML = ''; rightEl.innerHTML='';
  for(let i=0;i<left.length;i++){
    const L = left[i], R = right[i];
    const ldiv = document.createElement('div'); ldiv.className='line '+L.cls;
    ldiv.innerHTML = `<div class="lnum">${L.ln}</div><div class="content">${L.html}</div>`;
    leftEl.appendChild(ldiv);
    const rdiv = document.createElement('div'); rdiv.className='line '+R.cls;
    rdiv.innerHTML = `<div class="lnum">${R.ln}</div><div class="content">${R.html}</div>`;
    rightEl.appendChild(rdiv);
    // animate
    if(L.cls!=='equal' || R.cls!=='equal'){
      setTimeout(()=>{ ldiv.style.transform='translateY(-4px)'; ldiv.style.boxShadow='0 8px 20px rgba(0,0,0,0.06)'; rdiv.style.transform='translateY(-4px)'; rdiv.style.boxShadow='0 8px 20px rgba(0,0,0,0.06)'; }, 90*i);
      setTimeout(()=>{ ldiv.style.transform=''; ldiv.style.boxShadow=''; rdiv.style.transform=''; rdiv.style.boxShadow=''; }, 90*i+700);
    }
  }
  const statsEl = document.getElementById('stats');
  statsEl.textContent = `Lines: baseline ${a.length}, current ${b.length} — added ${added}, removed ${removed}, unchanged ${equal}`;
  return {added, removed, equal};
}

function download(name, text){
  const blob = new Blob([text], {type:'text/html'});
  const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url);
}

document.getElementById('closeBtn').addEventListener('click', ()=> window.close());
document.getElementById('downloadBase').addEventListener('click', ()=> download('baseline.html', window.__baseline_raw||''));
document.getElementById('downloadCurr').addEventListener('click', ()=> download('current.html', window.__current_raw||''));

chrome.storage.local.get(['__diff_baseline','__diff_current'], (data)=>{
  const baseline = (data.__diff_baseline && data.__diff_baseline.html) ? data.__diff_baseline.html : (data.__diff_baseline||'');
  const current = (data.__diff_current && data.__diff_current.html) ? data.__diff_current.html : (data.__diff_current||'');
  window.__baseline_raw = baseline; window.__current_raw = current;
  document.getElementById('baselineTime').textContent = data.__diff_baseline && data.__diff_baseline.created ? new Date(data.__diff_baseline.created).toLocaleString() : '';
  document.getElementById('currentTime').textContent = data.__diff_current && data.__diff_current.created ? new Date(data.__diff_current.created).toLocaleString() : '';
  const url = (data.__diff_current && data.__diff_current.url) || (data.__diff_baseline && data.__diff_baseline.url) || '';
  document.getElementById('meta').textContent = url;
  render(baseline, current);
});