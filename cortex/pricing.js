(() => {
const LOCKS_API = 'https://lastmind-compile-backend.onrender.com';
async function getAuthToken() {
  const client = window.supabaseClient;
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data?.session?.access_token || null;
}
// Tokens always come from the current session, never a stale shared storage key.
function setAuthToken() {}
function showLoginRequired() { window.location.href = '/'; }
async function fetchLockBalance() {
  const token = await getAuthToken();
  if (!token) return null;
  const res = await fetch(`${LOCKS_API}/locks/balance`, {headers:{Authorization:`Bearer ${token}`}});
  if (!res.ok) return null;
  return res.json();
}
async function displayLockBalance() {
  if (!await getAuthToken()) return;
  try {
    const balance = await fetchLockBalance();
    if (!balance) return;
    const chip = document.getElementById('locksBalanceAmount');
    if (chip) chip.textContent = balance.balance.toLocaleString();
  } catch(err) { console.warn('Could not refresh pricing:',err.message); }
}
function initPricing() { displayLockBalance(); }
window.LastMindPricing = {fetchLockBalance,displayLockBalance,initPricing,setAuthToken};
})();
