
document.getElementById('captureBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: () => document.documentElement.outerHTML
        }, (results) => {
            if (results && results[0] && results[0].result) {
                chrome.storage.local.set({ baseline: results[0].result }, () => {
                    document.getElementById('output').innerText = 'Baseline captured.';
                });
            }
        });
    });
});

document.getElementById('compareBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: () => document.documentElement.outerHTML
        }, (results) => {
            if (results && results[0] && results[0].result) {
                let currentHTML = results[0].result;
                chrome.storage.local.get('baseline', (data) => {
                    if (!data.baseline) {
                        document.getElementById('output').innerText = 'No baseline found. Please capture first.';
                        return;
                    }
                    let diff = Diff.createTwoFilesPatch('Baseline', 'Current', data.baseline, currentHTML);
                    let diffHTML = Diff.createPatch('diff', data.baseline, currentHTML);
                    document.getElementById('output').innerHTML = Diff.diffWords(data.baseline, currentHTML)
                        .map(part => {
                            const color = part.added ? 'ins' : part.removed ? 'del' : 'span';
                            return `<${color}>${part.value}</${color}>`;
                        }).join('');
                });
            }
        });
    });
});
