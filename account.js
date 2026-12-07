(() => {
  'use strict';

  const project = 'https://qxlwxskkckqtdiufrwsf.supabase.co';
  const publishableKey = 'sb_publishable_RUsp5tLIEyTd-KFJ2Jym4g_StXSgaGz';
  const sessionKey = 'ascend-account-session-v1';
  const form = $('accountForm');
  const controls = $('cloudControls');
  const message = $('accountMessage');

  let session = null;
  try {
    session = JSON.parse(sessionStorage.getItem(sessionKey));
  } catch {
    // Account actions still work when session storage is unavailable.
  }

  function remember(nextSession) {
    session = nextSession;
    try {
      if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
      else sessionStorage.removeItem(sessionKey);
    } catch {
      // Keep the current session in memory.
    }
  }

  async function request(path, {method = 'GET', body, token, prefer} = {}) {
    const headers = {apikey: publishableKey};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    if (prefer) headers.Prefer = prefer;
    const response = await fetch(project + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      const error = new Error('Supabase request failed');
      error.status = response.status;
      throw error;
    }
    return response.status === 204 ? null : response.json();
  }

  function useAuth(result, username) {
    if (!result.access_token || !result.refresh_token || !result.user?.id) {
      throw new Error('Account session missing');
    }
    remember({
      username,
      userId: result.user.id,
      accessToken: result.access_token,
      refreshToken: result.refresh_token,
      expiresAt: Date.now() + result.expires_in * 1000
    });
  }

  function showAccount(text = '') {
    form.hidden = Boolean(session);
    controls.hidden = !session;
    message.textContent = text || (session ? 'Signed in as ' + session.username + '.' : '');
  }

  async function accessToken() {
    if (session.expiresAt - Date.now() > 30000) return session.accessToken;
    try {
      const result = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: {refresh_token: session.refreshToken}
      });
      useAuth(result, session.username);
      return session.accessToken;
    } catch (error) {
      if ([400, 401, 403].includes(error.status)) {
        remember(null);
        switchPlayer(null);
        showAccount('Your session expired. Sign in again.');
      }
      throw error;
    }
  }

  async function run(action, failure) {
    const buttons = [...form.querySelectorAll('button'), ...controls.querySelectorAll('button')];
    buttons.forEach(button => { button.disabled = true; });
    try {
      await action();
    } catch (error) {
      if (session || !message.textContent.includes('session expired')) {
        message.textContent = error.status === 429 ? 'Too many attempts. Try again in a few minutes.' : failure;
      }
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const creating = event.submitter?.value === 'signup';
    const username = $('accountUsername').value.toLowerCase();
    const passwordInput = $('accountPassword');
    const password = passwordInput.value;
    if (!/^[a-z0-9_]{3,24}$/.test(username) || password.length < 10 ||
        new TextEncoder().encode(password).length > 72) {
      message.textContent = 'Use 3–24 letters, numbers, or underscores for the username and a password of 10–72 bytes.';
      return;
    }
    // The reserved domain lets Supabase Auth use a username without a real mailbox.
    const body = {email: username + '@ascend.invalid', password};
    const guestProgress = creating ? structuredClone(state) : null;
    message.textContent = creating ? 'Creating account…' : 'Signing in…';
    run(async () => {
      const path = creating ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
      const result = await request(path, {method: 'POST', body});
      useAuth(result, username);
      passwordInput.value = '';
      switchPlayer(session.userId, guestProgress);
      showAccount(creating ? 'Account created. Select Save to cloud to upload your progress.' : '');
    }, creating ? 'Could not create the account. Try a different username or try again online.' :
      'Could not sign in. Check your username, password, and connection.');
  });

  const savePath = '/rest/v1/ascend_saves';
  const playerFilter = () => '?user_id=eq.' + encodeURIComponent(session.userId);

  async function getCloudSave(token) {
    const rows = await request(savePath + playerFilter() + '&select=progress,revision', {token});
    return rows[0];
  }

  $('cloudSave').onclick = () => run(async () => {
    const token = await accessToken();
    const previous = await getCloudSave(token);
    if (previous && !confirm('Replace the cloud save with progress from this device?')) return;

    const revision = crypto.randomUUID();
    const progress = structuredClone(state);
    const rows = previous
      ? await request(savePath + playerFilter() + '&revision=eq.' + encodeURIComponent(previous.revision), {
          method: 'PATCH', body: {progress, revision}, token, prefer: 'return=representation'
        })
      : await request(savePath, {
          method: 'POST', body: {user_id: session.userId, progress, revision}, token, prefer: 'return=representation'
        });
    message.textContent = rows.length === 1
      ? 'Progress saved to your account.'
      : 'The cloud save changed on another device. Load it before saving again.';
  }, 'Could not save to the cloud. Progress on this device is still available.');

  $('cloudLoad').onclick = () => run(async () => {
    const token = await accessToken();
    const saved = await getCloudSave(token);
    if (!saved) {
      message.textContent = 'This account has no cloud save yet.';
      return;
    }
    if (!confirm('Replace progress on this device for this account with the cloud save?')) return;
    switchPlayer(session.userId, saved.progress);
    message.textContent = 'Cloud save loaded.';
  }, 'Could not load the cloud save. Try again online.');

  $('accountSignOut').onclick = () => run(async () => {
    const token = session.accessToken;
    remember(null);
    switchPlayer(null);
    showAccount('Signed out.');
    try {
      await request('/auth/v1/logout?scope=local', {method: 'POST', token});
    } catch {
      // This browser is already signed out.
    }
  }, 'Could not finish signing out.');

  if (session) switchPlayer(session.userId);
  showAccount();
})();
