// Marks that scripts run. If the page script never arrives, the text shows after a moment anyway.
document.documentElement.classList.add('js');
setTimeout(function () { if (!window.__izoo) document.documentElement.classList.remove('js'); }, 4000);
