export const serverAddress = 'luminaramc.org';

export type CommunityStatus = {
  server: string | null;
  discord: string | null;
};

const unavailable = 'Status unavailable';

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function serverStatus(data: unknown): string {
  if (!data || typeof data !== 'object' || !('online' in data))
    return unavailable;
  if (
    data.online === false ||
    ('protocol' in data && (data.protocol === 1 || data.protocol === '1'))
  ) {
    return 'Server offline';
  }
  if (data.online !== true) return unavailable;
  const players = 'players' in data && data.players;
  const count =
    players && typeof players === 'object' && 'online' in players
      ? players.online
      : null;
  const online = isCount(count) ? `${count} online` : 'Server online';
  const version =
    'version' in data && typeof data.version === 'string'
      ? data.version.replace(/^Cherry Blossom /, '').trim()
      : '';
  return version ? `${online} - ${version}` : online;
}

function discordStatus(data: unknown): string {
  if (
    !data ||
    typeof data !== 'object' ||
    !('presence_count' in data) ||
    !isCount(data.presence_count)
  ) {
    return unavailable;
  }
  const count = data.presence_count;
  return `${count} ${count === 1 ? 'user' : 'users'} online`;
}

/** Each service can finish or time out independently. A late response cannot update a departed page. */
export function loadCommunityStatus(status: CommunityStatus) {
  const controller = new AbortController();
  const { signal } = controller;
  const timer = setTimeout(() => {
    controller.abort();
    status.server ??= unavailable;
    status.discord ??= unavailable;
  }, 8000);

  async function load(
    key: keyof CommunityStatus,
    url: string,
    format: (data: unknown) => string
  ) {
    try {
      const response = await fetch(url, { signal });
      const data: unknown = response.ok ? await response.json() : null;
      if (!signal.aborted) status[key] = format(data);
    } catch {
      if (!signal.aborted) status[key] = unavailable;
    }
  }

  void Promise.all([
    load('server', `https://api.mcsrvstat.us/2/${serverAddress}`, serverStatus),
    load(
      'discord',
      'https://discord.com/api/guilds/865519986806095902/widget.json',
      discordStatus
    ),
  ]).then(() => clearTimeout(timer));

  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}

export async function copyServerAddress(address?: HTMLElement) {
  try {
    await navigator.clipboard.writeText(serverAddress);
    return 'Address copied';
  } catch {
    // Selection still works on insecure origins and when clipboard access is denied.
    if (address?.isConnected)
      address.ownerDocument.getSelection()?.selectAllChildren(address);
    return 'Copy the address manually';
  }
}
