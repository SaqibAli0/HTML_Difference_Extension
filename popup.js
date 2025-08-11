const captureBtn = document.getElementById('capture');
const compareBtn = document.getElementById('compare');
const historyBtn = document.getElementById('history');
const statusEl = document.getElementById('status');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');

function showStatus(msg, timeout=2500){
  statusEl.textContent = msg; statusEl.classList.add('show');
  setTimeout(()=> statusEl.classList.remove('show'), timeout);
}

async function getActiveTab(){ const tabs = await chrome.tabs.query({active:true,currentWindow:true}); return tabs[0]; }

captureBtn.addEventListener('click', async ()=>{
  const tab = await getActiveTab(); if(!tab){ showStatus('No active tab'); return; }
  chrome.scripting.executeScript({target:{tabId:tab.id}, func: ()=>document.documentElement.outerHTML})
    .then(([r])=>{
      const html = r.result||'';
      const key = 'history';
      chrome.storage.local.get([key], (data)=>{
        const map = data[key] || {};
        const now = new Date().toISOString();
        const entry = { url: tab.url, origin: new URL(tab.url).origin, html, created: now };
        if(!map[tab.url]) map[tab.url]=[];
        map[tab.url].push(entry);
        chrome.storage.local.set({ [key]: map }, ()=>{
          showStatus('✅ Baseline saved for this page');
        });
      });
    }).catch(e=>{ console.error(e); showStatus('Error capturing page'); });
});

compareBtn.addEventListener('click', async ()=>{
  const tab = await getActiveTab(); if(!tab){ showStatus('No active tab'); return; }
  const key = 'history';
  chrome.storage.local.get([key], (data)=>{
    const map = data[key] || {};
    const arr = map[tab.url] || [];
    if(arr.length===0){ showStatus('No baseline saved for this URL'); return; }
    const latest = arr[arr.length-1];
    chrome.storage.local.set({ '__diff_baseline': latest, '__diff_current': {url:tab.url, html:null, created:new Date().toISOString()} }, ()=>{
      // capture current html then open compare
      chrome.scripting.executeScript({target:{tabId:tab.id}, func: ()=>document.documentElement.outerHTML})
        .then(([r])=>{
          const currentHtml = r.result||'';
          chrome.storage.local.set({ '__diff_current': {...latest, html: currentHtml, created:new Date().toISOString()} }, ()=>{
            const url = chrome.runtime.getURL('compare.html');
            chrome.tabs.create({ url });
          });
        });
    });
  });
});

historyBtn.addEventListener('click', async ()=>{
  const url = chrome.runtime.getURL('history.html');
  chrome.tabs.create({ url });
});

exportBtn.addEventListener('click', ()=>{
  chrome.storage.local.get(['history'], (data)=>{
    const blob = new Blob([JSON.stringify(data.history||{})], {type:'application/json'});
    const u = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=u; a.download='html-diff-history.json'; a.click(); URL.revokeObjectURL(u);
  });
});

importBtn.addEventListener('click', ()=> importFile.click());
importFile.addEventListener('change', (e)=>{
  const f = e.target.files[0]; if(!f) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      const json = JSON.parse(reader.result);
      chrome.storage.local.get(['history'], (data)=>{
        const existing = data.history||{};
        // merge: append entries for same URL
        Object.keys(json).forEach(url=>{
          if(!existing[url]) existing[url]=[];
          existing[url] = existing[url].concat(json[url]);
        });
        chrome.storage.local.set({ history: existing }, ()=> showStatus('Import complete'));
      });
    }catch(err){ showStatus('Import failed'); }
  };
  reader.readAsText(f);
});