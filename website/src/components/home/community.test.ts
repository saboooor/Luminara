import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import {
  copyServerAddress,
  loadCommunityStatus,
  serverAddress,
  type CommunityStatus,
} from './community';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function start() {
  vi.useFakeTimers();
  const status: CommunityStatus = { server: null, discord: null };
  const stop = loadCommunityStatus(status);
  return { status, stop };
}

describe('Luminara live status', () => {
  it('starts both lookups and displays zero players and a single Discord user', async () => {
    const request = vi.fn((url: string) =>
      Response.json(
        url.includes('discord.com')
          ? { presence_count: 1 }
          : {
              online: true,
              players: { online: 0 },
              version: 'Cherry Blossom 1.21',
            }
      )
    );
    vi.stubGlobal('fetch', request);
    const { status } = start();
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      'https://api.mcsrvstat.us/2/luminaramc.org',
      'https://discord.com/api/guilds/865519986806095902/widget.json',
    ]);
    await vi.advanceTimersByTimeAsync(0);
    expect(status).toEqual({
      server: '0 online - 1.21',
      discord: '1 user online',
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps Discord visible through a server outage', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(Response.json({ presence_count: 0 }))
    );
    const { status } = start();
    await vi.advanceTimersByTimeAsync(0);
    expect(status).toEqual({
      server: 'Status unavailable',
      discord: '0 users online',
    });
  });

  it.each([
    [{ online: false }, 'Server offline'],
    [{ online: true, protocol: 1 }, 'Server offline'],
    [{ online: true, protocol: '1' }, 'Server offline'],
    [{ online: true, players: { online: 42 } }, '42 online'],
    [{ online: true, players: { online: -1 } }, 'Server online'],
    [{ online: 'false' }, 'Status unavailable'],
    [null, 'Status unavailable'],
  ])('handles offline or incomplete data %j', async (data, expected) => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json(data))
        .mockResolvedValueOnce(Response.json({ presence_count: -1 }))
    );
    const { status } = start();
    await vi.advanceTimersByTimeAsync(0);
    expect(status).toEqual({ server: expected, discord: 'Status unavailable' });
  });

  it('does not mistake errors and unreadable JSON for genuine service counts', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({ online: false }, { status: 503 })
        )
        .mockResolvedValueOnce(new Response('<html>Rate limited</html>'))
    );
    const { status } = start();
    await vi.advanceTimersByTimeAsync(0);
    expect(status).toEqual({
      server: 'Status unavailable',
      discord: 'Status unavailable',
    });
  });

  it('times out a slow request without clearing a successful result or accepting late data', async () => {
    let finish!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ online: false }))
        .mockReturnValueOnce(pending)
    );
    const { status } = start();
    await vi.advanceTimersByTimeAsync(200);
    expect(status).toEqual({ server: 'Server offline', discord: null });
    await vi.advanceTimersByTimeAsync(8000);
    expect(status).toEqual({
      server: 'Server offline',
      discord: 'Status unavailable',
    });
    finish(Response.json({ presence_count: 15 }));
    await vi.advanceTimersByTimeAsync(0);
    expect(status.discord).toBe('Status unavailable');
  });

  it('cancels both requests on navigation and ignores their results', async () => {
    const signals: AbortSignal[] = [];
    vi.stubGlobal('fetch', (_url: string, init: { signal: AbortSignal }) => {
      signals.push(init.signal);
      return Response.json({ online: true, presence_count: 10 });
    });
    const { status, stop } = start();
    stop();
    await vi.advanceTimersByTimeAsync(9000);
    expect(signals.map((signal) => signal.aborted)).toEqual([true, true]);
    expect(status).toEqual({ server: null, discord: null });
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('server address', () => {
  it('only confirms a successful clipboard write for this server', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(serverAddress).toBe('luminaramc.org');
    expect(await copyServerAddress()).toBe('Address copied');
    expect(writeText).toHaveBeenCalledWith(serverAddress);
  });

  it('falls back to selecting just the IP when the clipboard is missing or blocked', async () => {
    const selectAllChildren = vi.fn();
    const address = {
      isConnected: true,
      ownerDocument: { getSelection: () => ({ selectAllChildren }) },
    } as unknown as HTMLElement;
    for (const clipboard of [
      undefined,
      { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    ]) {
      vi.stubGlobal('navigator', { clipboard });
      expect(await copyServerAddress(address)).toBe(
        'Copy the address manually'
      );
      expect(selectAllChildren).toHaveBeenCalledWith(address);
    }
    expect(selectAllChildren).toHaveBeenCalledTimes(2);
  });
});
