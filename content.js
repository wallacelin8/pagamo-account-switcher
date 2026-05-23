setInterval(() => {
  const currentPath = window.location.pathname;
  const isSignInPage = currentPath.includes('/sign_in');
  
  if (isSignInPage) {
    injectLoginQuickButton(); 
  } else {
    injectSwitcherButton();
    hijackLogoutButton();
  }

  const attemptedAccount = sessionStorage.getItem('p_attempt_account');
  const attemptedTime = sessionStorage.getItem('p_attempt_time');
  const attemptedUrl = sessionStorage.getItem('p_attempt_url');

  if (attemptedAccount && attemptedTime && attemptedUrl) {
    const timePassed = Date.now() - parseInt(attemptedTime, 10);

    if (timePassed < 1500 && currentPath === attemptedUrl) {
      return;
    }

    if (attemptedUrl.includes('/sign_in')) {
      if (!isSignInPage) {
        clearAttemptMarker();
      } else if (timePassed > 4000) {
        handleCookieFailure(attemptedAccount);
      }
    } else {
      if (isSignInPage) {
        handleCookieFailure(attemptedAccount);
      } else if (timePassed > 4000) {
        clearAttemptMarker();
      }
    }
  }
}, 500);

function clearAttemptMarker() {
  sessionStorage.removeItem('p_attempt_account');
  sessionStorage.removeItem('p_attempt_time');
  sessionStorage.removeItem('p_attempt_url');
}

function handleCookieFailure(accountName) {
  clearAttemptMarker();
  
  if (accountName.endsWith('(已失效)')) {
    alert(`提示：【${accountName}】的 Cookie 已過期失效，請使用帳號密碼重新登入後至遊戲內重新儲存。`);
    return;
  }

  chrome.runtime.sendMessage({ action: "get_sessions" }, (response) => {
    const sessions = response.sessions || {};
    if (sessions[accountName]) {
      const expiredName = `${accountName}(已失效)`;
      
      sessions[expiredName] = sessions[accountName];
      delete sessions[accountName];
      
      chrome.runtime.sendMessage({ action: "update_sessions", sessions }, () => {
        alert(`提示：偵測到【${accountName}】的 Cookie 已過期失效！\n請先使用帳密重新登入，進入遊戲地圖後刪除原資料，再次新增並點擊「儲存」即可覆蓋並修復。`);
        window.location.reload();
      });
    } else {
      alert(`提示：【${accountName}】的 Cookie 已過期失效，且在儲存列表中找不到該帳號。`);
    }
  });
}

setInterval(() => {
  const isSignInPage = window.location.pathname.includes('/sign_in');
  
  if (isSignInPage) {
    injectLoginQuickButton();
  } else {
    injectSwitcherButton();
    hijackLogoutButton();
  }
}, 500);


function injectLoginQuickButton() {
  if (document.getElementById('p-quick-login-btn')) return;

  const titleElements = document.querySelectorAll('h2');
  let targetTitle = null;
  for (let h2 of titleElements) {
    if (h2.innerText.includes('使用帳號登入')) {
      targetTitle = h2;
      break;
    }
  }

  if (!targetTitle) return;

  const quickBtn = document.createElement('button');
  quickBtn.id = 'p-quick-login-btn';
  quickBtn.type = 'button';
  quickBtn.innerText = '⚡ 快速登入已儲存帳號';

  quickBtn.style.cssText = `
    width: 100%;
    height: 40px;
    margin-top: 15px;
    margin-bottom: 15px;
    background-color: #fffbf0;
    color: #d35400;
    border: 2px solid #f39c12;
    border-radius: 20px;
    font-size: 15px;
    font-weight: bold;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    transition: all 0.2s ease-in-out;
  `;

  quickBtn.addEventListener('mouseenter', () => {
    quickBtn.style.backgroundColor = '#f39c12';
    quickBtn.style.color = '#ffffff';
  });
  quickBtn.addEventListener('mouseleave', () => {
    quickBtn.style.backgroundColor = '#fffbf0';
    quickBtn.style.color = '#d35400';
  });

  quickBtn.addEventListener('click', (e) => {
    e.preventDefault();
    openHomepageModernModal(); 
  });

  targetTitle.parentNode.insertBefore(quickBtn, targetTitle.nextSibling);
  return true;
}

const authObserver = new MutationObserver((mutations, obs) => {
  if (injectLoginQuickButton()) {
  }
});

authObserver.observe(document.body, { childList: true, subtree: true });

document.addEventListener('click', function(e) {
  const logoutBtn = e.target.closest('#signout-button') || 
                    e.target.closest('[data-tracking="ga-ch-home-page-header-profile-sign-out"]');
  
  if (logoutBtn) {
    e.preventDefault();
    e.stopPropagation();
    
    if (confirm("提示：已啟動多帳號擴充功能，點擊登出僅會清除本地登入狀態，此動作不會導致已儲存的cookie失效。")) {
      console.log("⚡ [擴充功能] 正在執行主頁無傷登出...");
      
      chrome.runtime.sendMessage({ action: "clear_current" }, () => {
        window.location.href = 'https://www.pagamo.org/sign_in';
      });
    }
  }
}, true);


function getNativeClass(selectorPart, classPrefix, fallback) {
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.selectorText && rule.selectorText.includes(selectorPart)) {
          const match = rule.selectorText.match(new RegExp(`(${classPrefix}[a-zA-Z0-9_-]+)`));
          if (match) return match[1];
        }
      }
    } catch (e) {}
  }
  return fallback;
}

function injectSwitcherButton() {
  const targetLinks = document.querySelectorAll('a[href*="/learning_data/student/performance"]');
  if (targetLinks.length === 0) return;

  targetLinks.forEach(targetLink => {
    if (targetLink.dataset.injected === 'true') return;
    targetLink.dataset.injected = 'true';

    const targetDiv = targetLink.querySelector('div.sys_font') || targetLink.querySelector('div:last-child');
    if (targetDiv) {
      const textContainer = targetDiv.querySelector('div') || targetDiv;
      textContainer.innerText = "切換帳號";
    }

    targetLink.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openAccountSwitcherModal();
    });
  });
}

function hijackLogoutButton() {
  const logoutLi = document.getElementById('logout_li');
  if (!logoutLi) return;

  if (logoutLi.dataset.hijacked === 'true') return;
  logoutLi.dataset.hijacked = 'true';

  logoutLi.style.cursor = 'pointer';
  logoutLi.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (confirm("提示：已啟動多帳號擴充功能，點擊登出僅會清除本地登入狀態，此動作不會導致已儲存的cookie失效。")) {
      chrome.runtime.sendMessage({ action: "clear_current" }, () => {
        window.location.href = 'https://www.pagamo.org/sign_in';
      });
    }
  }, true);
}

function openAccountSwitcherModal() {
  if (document.getElementById('pagamo-cookie-modal')) {
    document.getElementById('pagamo-cookie-modal').style.display = 'flex';
    refreshModalList();
    return;
  }

  const panelClass = getNativeClass('.panel', 'pgo-style-panel-', 'pgo-style-panel-3OxA6e');
  const bannerClass = getNativeClass('.title_setting_bg', 'pgo-style-banner-', 'pgo-style-banner-oAO6ND');
  const closeClass = getNativeClass('.btn_exit', 'pgo-style-close-button-', 'pgo-style-close-button-3cFGRn');
  const paperWrapperClass = getNativeClass('panel-paper', 'pgo-style-panel-paper-', 'pgo-style-panel-paper-1C6DVD');
  const outerContainerClass = getNativeClass('container-outer', 'pgo-style-container-outer-', 'pgo-style-container-outer-13Meks');
  const panelPaperClass = getNativeClass('.panel_paper', 'pgo-style-panel-paper-', 'pgo-style-panel-paper-2d7xVW');
  const innerContainerClass = getNativeClass('container-inner', 'pgo-style-container-inner-', 'pgo-style-container-inner-2DiU08');

  const modalOverlay = document.createElement('div');
  modalOverlay.id = 'pagamo-cookie-modal';
  modalOverlay.className = 'ReactModal__Overlay ReactModal__Overlay--after-open';
  modalOverlay.style.cssText = 'position: fixed; inset: 0px; background-color: rgba(0, 0, 0, 0.7); z-index: 999999; display: flex; justify-content: center; align-items: center;';

  modalOverlay.innerHTML = `
    <div class="ReactModal__Content ReactModal__Content--after-open" style="position: absolute; inset: 50% auto auto 50%; background: transparent; overflow: visible; outline: none; padding: 0px; box-sizing: border-box; user-select: none; transform: translate(-50%, -50%);">
      <div class="common_ui_sprite panel ${panelClass}" data-with-tabs="true" style="transform: scale(1); position: relative;">
        <div class="new_message_sprite title_setting_bg ${bannerClass}" style="display: flex; justify-content: center; align-items: center; pointer-events: none;">
          <div style="color: #fff; font-size: 22px; font-weight: bold; margin-top: -32px; font-family: sans-serif; text-shadow: 2px 2px 0px #4a2e1b, -1px -1px 0px #4a2e1b, 1px -1px 0px #4a2e1b, -1px 1px 0px #4a2e1b;">帳 號 切 換</div>
        </div>
        <div id="p-modal-close" class="common_ui_sprite btn_exit cursor_pointer ${closeClass}"></div>
        <div class="${paperWrapperClass}">
          <div class="${outerContainerClass}" data-with-tabs="true" style="margin-top: 0px !important;">
            <div class="common_ui_sprite panel_paper ${panelPaperClass}"></div>
            <div class="${innerContainerClass}" style="position: absolute !important; top: 170px !important; bottom: -100px !important; left: 45px !important; right: 45px !important; width: auto !important; height: auto !important; margin: 0 !important; padding: 0 10px !important; box-sizing: border-box !important; display: flex !important; flex-direction: column !important; gap: 8px !important; z-index: 10 !important; overflow: hidden !important;">
              <button id="p-clearCurrentBtn" style="width: 250px !important; padding: 8px; background: #e67e22; color: white; border: 2px solid #543729; border-radius: 6px; font-weight: bold; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.2); font-size: 13px; flex-shrink: 0; align-self: center !important;">準備登入新帳號 (無傷登出)</button>
              <div style="height: 1px; background: #746a50; margin: 2px auto; opacity: 0.8; flex-shrink: 0; width: 60%;"></div>
              <h4 style="margin: 0; color: #543729; padding-left: 70px; font-size: 13px; font-weight: bold; flex-shrink: 0; text-align: left;">儲存此帳號的登入狀態：</h4>
              <div style="display: flex; gap: 6px; align-items: center; flex-shrink: 0; width: 280px !important; box-sizing: border-box !important; margin: 0 auto !important;">
                <input type="text" id="p-sessionName" placeholder="輸入帳號標籤 (如: 妹妹的)" style="flex: 1 !important; min-width: 0 !important; padding: 6px; border: 2px solid #decfa8; border-radius: 6px; background: #fffbf0; color: #543729 !important; outline: none; font-size: 13px; height: 32px; box-sizing: border-box;">
                <button id="p-saveBtn" style="padding: 0 12px; background: #27ae60; color: white; border: 2px solid #543729; border-radius: 6px; font-weight: bold; cursor: pointer; height: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.2); font-size: 13px; flex-shrink: 0;">儲存</button>
              </div>
              <div style="height: 1px; background: #746a50; margin: 2px auto; opacity: 0.8; flex-shrink: 0; width: 60%;"></div>
              <h4 style="margin: 0; color: #543729; padding-left: 70px; font-size: 13px; font-weight: bold; flex-shrink: 0; text-align: left;">已儲存的帳號列表：</h4>
              
              <div id="p-sessionList" style="max-height: 160px !important; overflow-y: auto !important; display: block !important; width: 100% !important; box-sizing: border-box !important; padding: 4px 0 !important;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modalOverlay);

  document.getElementById('p-modal-close').onclick = () => modalOverlay.style.display = 'none';
  modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) modalOverlay.style.display = 'none'; });

  document.getElementById('p-clearCurrentBtn').onclick = () => {
    if (confirm("確定要清除本地登入狀態嗎？這不會讓已存帳號失效。")) {
      chrome.runtime.sendMessage({ action: "clear_current" }, () => window.location.href = 'https://www.pagamo.org/sign_in');
    }
  };

  document.getElementById('p-saveBtn').onclick = () => {
    const name = document.getElementById('p-sessionName').value.trim();
    if (!name) return alert("請輸入帳號名稱！");
    chrome.runtime.sendMessage({ action: "save_session", name: name }, () => {
      document.getElementById('p-sessionName').value = '';
      refreshModalList();
    });
  };

  refreshModalList();
}

function refreshModalList() {
  chrome.runtime.sendMessage({ action: "get_sessions" }, (response) => {
    const sessions = response.sessions || {};
    const listDiv = document.getElementById('p-sessionList');
    if (!listDiv) return;
    
    listDiv.innerHTML = '';
    if (Object.keys(sessions).length === 0) {
      listDiv.innerHTML = '<p style="color: #8a6d51; text-align: center; font-size: 13px; margin: 10px 0;">目前空空如也。</p>';
      return;
    }

    for (let name in sessions) {
      let item = document.createElement('div');
      item.style.cssText = 'background: #fffbf0 !important; border: 2px solid #decfa8 !important; border-radius: 6px !important; padding: 6px 12px !important; display: flex !important; justify-content: space-between !important; align-items: center !important; box-shadow: inset 0 1px 3px rgba(0,0,0,0.05) !important; width: 75% !important; min-height: 44px !important; box-sizing: border-box !important; margin: 0 auto 8px auto !important;';
      item.innerHTML = `
        <div style="font-weight: bold; color: #543729; font-size: 14px; max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${name}</div>
        <div style="display: flex; gap: 4px; flex-shrink: 0;">
          <button class="btn-load" data-name="${name}" style="padding: 3px 8px; background: #2196F3; color: white; border: 1px solid #543729; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: bold;">載入</button>
          <button class="btn-edit" data-name="${name}" style="padding: 3px 5px; background: #e7e7e7; color: #333; border: 1px solid #543729; border-radius: 4px; cursor: pointer; font-size: 12px;">改</button>
          <button class="btn-delete" data-name="${name}" style="padding: 3px 5px; background: #f44336; color: white; border: 1px solid #543729; border-radius: 4px; cursor: pointer; font-size: 12px;">刪</button>
        </div>
      `;
      listDiv.appendChild(item);
    }

    listDiv.querySelectorAll('.btn-load').forEach(b => b.onclick = () => {
      sessionStorage.setItem('p_attempt_account', b.dataset.name);
      sessionStorage.setItem('p_attempt_time', Date.now().toString());
      sessionStorage.setItem('p_attempt_url', window.location.pathname);
      chrome.runtime.sendMessage({ action: "load_session", cookies: sessions[b.dataset.name] }, () => window.location.reload());
    });

    listDiv.querySelectorAll('.btn-edit').forEach(b => b.onclick = () => {
      const oldN = b.dataset.name;
      const newN = prompt(`請輸入「${oldN}」的新名稱：`, oldN);
      if (!newN || !newN.trim() || newN.trim() === oldN) return;
      sessions[newN.trim()] = sessions[oldN];
      delete sessions[oldN];
      chrome.runtime.sendMessage({ action: "update_sessions", sessions }, () => refreshModalList());
    });

    listDiv.querySelectorAll('.btn-delete').forEach(b => b.onclick = () => {
      if (confirm(`確定要刪除「${b.dataset.name}」嗎？`)) {
        delete sessions[b.dataset.name];
        chrome.runtime.sendMessage({ action: "update_sessions", sessions }, () => refreshModalList());
      }
    });
  });
}


function openHomepageModernModal() {
  if (document.getElementById('p-homepage-modern-modal')) {
    document.getElementById('p-homepage-modern-modal').style.display = 'flex';
    refreshModernList();
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'p-homepage-modern-modal';
  overlay.style.cssText = 'position: fixed; inset: 0px; background-color: rgba(0, 0, 0, 0.4); z-index: 9999999; display: flex; justify-content: center; align-items: center; backdrop-filter: blur(2px);';

  overlay.innerHTML = `
    <div style="background: #ffffff; border-radius: 20px; width: 360px; max-width: 90%; padding: 24px; box-shadow: 0 12px 32px rgba(0,0,0,0.15); position: relative; font-family: system-ui, -apple-system, sans-serif; box-sizing: border-box; user-select: none;">
      <div id="p-modern-close" style="position: absolute; top: 16px; right: 20px; font-size: 24px; color: #aaa; cursor: pointer;">&times;</div>
      <div style="font-size: 18px; font-weight: 800; color: #333333; text-align: center; margin-bottom: 16px; letter-spacing: 1px;">快速選擇帳號登入</div>
      <div id="p-modern-session-list" style="max-height: 260px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-right: 4px;"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById('p-modern-close').onclick = () => overlay.style.display = 'none';
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.style.display = 'none'; });

  refreshModernList();
}

function refreshModernList() {
  chrome.runtime.sendMessage({ action: "get_sessions" }, (response) => {
    const sessions = response.sessions || {};
    const listDiv = document.getElementById('p-modern-session-list');
    if (!listDiv) return;

    listDiv.innerHTML = '';
    if (Object.keys(sessions).length === 0) {
      listDiv.innerHTML = '<p style="color: #999; text-align: center; font-size: 13px; margin: 20px 0;">目前沒有儲存任何帳號。<br><span style="font-size:12px;color:#ccc;">請先登入遊戲內點擊「切換帳號」儲存。</span></p>';
      return;
    }

    for (let name in sessions) {
      let item = document.createElement('div');
      item.style.cssText = 'background: #f8f9fa; border: 1px solid #eaeaea; border-radius: 12px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; transition: all 0.2s;';
      item.innerHTML = `
        <div style="font-weight: 700; color: #333; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${name}</div>
        <div style="color: #2196F3; font-weight: bold; font-size: 12px; margin-left: 10px; flex-shrink: 0;">一鍵登入 →</div>
      `;

      item.onmouseover = () => { item.style.background = '#edf7ff'; item.style.borderColor = '#2196F3'; };
      item.onmouseout = () => { item.style.background = '#f8f9fa'; item.style.borderColor = '#eaeaea'; };

      item.onclick = () => {
        item.style.opacity = '0.5';
        sessionStorage.setItem('p_attempt_account', name);
        sessionStorage.setItem('p_attempt_time', Date.now().toString());
        sessionStorage.setItem('p_attempt_url', window.location.pathname);
        chrome.runtime.sendMessage({ action: "load_session", cookies: sessions[name] }, () => {
          window.location.reload();
        });
      };

      listDiv.appendChild(item);
    }
  });
}