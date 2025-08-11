// Simple line-based diff using LCS to align lines and show side-by-side
function computeLCS(a, b) {
  const n = a.length, m = b.length;
  const dp = Array(n+1).fill(null).map(()=>Array(m+1).fill(0));
  for (let i=n-1;i>=0;--i){
    for (let j=m-1;j>=0;--j){
      if (a[i] === b[j]) dp[i][j] = dp[i+1][j+1] + 1;
      else dp[i][j] = Math.max(dp[i+1][j], dp[i][j+1]);
    }
  }
  // backtrack
  const res = [];
  let i=0,j=0;
  while(i<n && j<m){
    if (a[i] === b[j]) { res.push({type:'equal', a:a[i], b:b[j]}); i++; j++; }
    else if (dp[i+1][j] >= dp[i][j+1]) { res.push({type:'remove', a:a[i]}); i++; }
    else { res.push({type:'add', b:b[j]}); j++; }
  }
  while(i<n){ res.push({type:'remove', a:a[i]}); i++; }
  while(j<m){ res.push({type:'add', b:b[j]}); j++; }
  return res;
}

function escapeHtml(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function renderSideBySide(baseline, current) {
  const aLines = baseline.split(/\r?\n/);
  const bLines = current.split(/\r?\n/);
  const ops = computeLCS(aLines, bLines);
  const left = [], right = [];
  ops.forEach(op => {
    if (op.type === 'equal') {
      left.push(`<div class="line">${escapeHtml(op.a)}</div>`);
      right.push(`<div class="line">${escapeHtml(op.b)}</div>`);
    } else if (op.type === 'remove') {
      left.push(`<div class="line remove">${escapeHtml(op.a)}</div>`);
      right.push(`<div class="line"></div>`);
    } else if (op.type === 'add') {
      left.push(`<div class="line"></div>`);
      right.push(`<div class="line add">${escapeHtml(op.b)}</div>`);
    }
  });
  document.getElementById('leftPre').innerHTML = left.join('');
  document.getElementById('rightPre').innerHTML = right.join('');
}

function downloadText(filename, text) {
  const blob = new Blob([text], {type:'text/html'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('closeBtn').addEventListener('click', ()=> window.close());
document.getElementById('toggleWhitespace').addEventListener('click', ()=> {
  const pres = document.querySelectorAll('.code');
  pres.forEach(p=> p.classList.toggle('whitespace'));
});

document.getElementById('downloadBaseline').addEventListener('click', ()=> {
  const t = window.__baseline_raw || '';
  downloadText('baseline.html', t);
});
document.getElementById('downloadCurrent').addEventListener('click', ()=> {
  const t = window.__current_raw || '';
  downloadText('current.html', t);
});

// Load stored baseline and current from storage
chrome.storage.local.get(['__diff_baseline','__diff_current','__diff_url'], (data) => {
  const baseline = data.__diff_baseline || '';
  const current = data.__diff_current || '';
  window.__baseline_raw = baseline;
  window.__current_raw = current;
  const url = data.__diff_url || '';
  document.getElementById('pageUrl').textContent = url;
  renderSideBySide(baseline, current);
});