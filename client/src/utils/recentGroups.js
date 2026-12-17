const STORAGE_KEY = 'splitmate.recentGroups';
const MAX_RECENT = 8;

export function getRecentGroups() {
  try {
    const groups = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(groups) ? groups : [];
  } catch {
    return [];
  }
}

export function rememberGroup(group) {
  if (!group?._id) return getRecentGroups();
  const recent = [
    { id: group._id, name: group.name, openedAt: new Date().toISOString() },
    ...getRecentGroups().filter(({ id }) => id !== group._id),
  ].slice(0, MAX_RECENT);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recent));
  return recent;
}

export function groupIdFromInput(value) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed, window.location.origin);
    const match = url.pathname.match(/^\/g\/([^/]+)\/?$/);
    if (match) return decodeURIComponent(match[1]);
  } catch {
    return trimmed;
  }
  return trimmed;
}
