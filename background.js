const DOMAIN = "pagamo.org";

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "get_sessions") {
    chrome.storage.local.get(['sessions'], (result) => {
      sendResponse({ sessions: result.sessions || {} });
    });
    return true;
  }

  if (request.action === "save_session") {
    chrome.cookies.getAll({ domain: DOMAIN }, (cookies) => {
      chrome.storage.local.get(['sessions'], (result) => {
        let sessions = result.sessions || {};
        sessions[request.name] = cookies;
        chrome.storage.local.set({ sessions }, () => {
          sendResponse({ success: true });
        });
      });
    });
    return true;
  }

  if (request.action === "clear_current") {
    clearCurrentCookies(() => sendResponse({ success: true }));
    return true;
  }

  if (request.action === "load_session") {
    clearCurrentCookies(() => {
      let setPromises = request.cookies.map(c => {
        let protocol = c.secure ? "https:" : "http:";
        let host = c.domain.startsWith('.') ? c.domain.slice(1) : c.domain;
        let cookieUrl = `${protocol}//${host}${c.path}`;
        
        let newCookie = {
          url: cookieUrl,
          name: c.name,
          value: c.value,
          path: c.path,
          secure: c.secure,
          httpOnly: c.httpOnly,
          expirationDate: c.expirationDate
        };
        if (c.domain.startsWith('.')) newCookie.domain = c.domain;
        return chrome.cookies.set(newCookie);
      });

      Promise.all(setPromises)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.toString() }));
    });
    return true;
  }

  if (request.action === "update_sessions") {
    chrome.storage.local.set({ sessions: request.sessions }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

function clearCurrentCookies(callback) {
  chrome.cookies.getAll({ domain: DOMAIN }, (currentCookies) => {
    let removePromises = currentCookies.map(c => {
      let protocol = c.secure ? "https:" : "http:";
      let host = c.domain.startsWith('.') ? c.domain.slice(1) : c.domain;
      let cookieUrl = `${protocol}//${host}${c.path}`;
      return chrome.cookies.remove({ url: cookieUrl, name: c.name });
    });
    Promise.all(removePromises).then(() => { if (callback) callback(); });
  });
}