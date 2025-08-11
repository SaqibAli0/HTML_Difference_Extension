function fmt(t){ return t? new Date(t).toLocaleString() : ''; }
function renderList(map, filter=''){
  const list = document.getElementById('list'); list.innerHTML='';
  const keys = Object.keys(map).sort();
  keys.forEach(url=>{
    if(filter && !url.includes(filter) && !(map[url]||[]).some(e=>e.origin.includes(filter))) return;
    const arr = map[url];
    arr.forEach((entry, idx)=>{
      const card = document.createElement('div'); card.className='card';
      const left = document.createElement('div'); left.innerHTML = `<div style="font-weight:600">${entry.url}</div><div class="meta">Saved: ${fmt(entry.created)}</div>`;
      const actions = document.createElement('div'); actions.className='actions';
      const cmpBtn = document.createElement('button'); cmpBtn.textContent='Compare'; cmpBtn.addEventListener('click', ()=>{
        chrome.storage.local.set({'__diff_baseline': entry}, ()=>{
          // capture current then open compare
          chrome.tabs.query({active:true,currentWindow:true}, (tabs)=>{
            const tab = tabs[0]; chrome.scripting.executeScript({target:{tabId:tab.id}, func: ()=>document.documentElement.outerHTML}).then(([r])=>{
              chrome.storage.local.set({'__diff_current': {...entry, html: r.result, created: new Date().toISOString()}}, ()=>{
                const url = chrome.runtime.getURL('compare.html'); chrome.tabs.create({url});
              });
            });
          });
        });
      });
      const delBtn = document.createElement('button'); delBtn.textContent='Delete'; delBtn.style.background='#ef4444'; delBtn.addEventListener('click', ()=>{
        if(!confirm('Delete this baseline?')) return;
        chrome.storage.local.get(['history'], (data)=>{
          const h = data.history||{}; h[url].splice(idx,1); if(h[url].length===0) delete h[url]; chrome.storage.local.set({history: h}, ()=> renderList(h));
        });
      });
      actions.appendChild(cmpBtn); actions.appendChild(delBtn);
      card.appendChild(left); card.appendChild(actions);
      list.appendChild(card);
    });
  });
}

document.getElementById('filter').addEventListener('input', (e)=>{
  chrome.storage.local.get(['history'], (data)=> renderList(data.history||{}, e.target.value));
});
document.getElementById('close').addEventListener('click', ()=> window.close());
chrome.storage.local.get(['history'], (data)=> renderList(data.history||{}));