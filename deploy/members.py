"""Serve each music profile from a separate, bounded resolver container.

Only the site user can open the Unix socket. The first line is a server-issued
account ID. Nothing from the web request is used as a Docker option, path or URL.
"""
import asyncio
import grp
import logging
import os
from pathlib import Path
import pwd
import re
import signal
import stat
import time

# Keep the release symlink until each launch. Resolve both mounts together.
ROOT = Path(__file__).absolute().parents[1]
STATE = Path(os.environ.get('STATE_DIRECTORY', '/var/lib/donson-music-members'))
RUNTIME = Path(os.environ.get('RUNTIME_DIRECTORY', '/run/donson-music-members'))
LABEL = 'donson-music.member=1'
PREFIX = 'dmusic-member-'
ID = re.compile(r'[a-f0-9]{32}')
MAX_ACTIVE, IDLE_SECONDS = 4, 240


async def docker(*args, timeout=15):
    proc = await asyncio.create_subprocess_exec(
        '/usr/bin/docker', *args, stdin=asyncio.subprocess.DEVNULL,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
    try:
        output, _ = await asyncio.wait_for(proc.communicate(), timeout)
        return proc.returncode, output.decode('ascii', errors='ignore').strip()
    finally:
        if proc.returncode is None:
            proc.kill()
            await proc.wait()


def directory(path, uid, gid):
    path.mkdir(mode=0o700, exist_ok=True)
    if not stat.S_ISDIR(path.lstat().st_mode):
        raise ValueError('Invalid resolver directory')
    os.chown(path, uid, gid, follow_symlinks=False)
    path.chmod(0o700)


class Runtime:
    def __init__(self):
        user = pwd.getpwnam('dmusic-member')
        self.uid, self.gid = user.pw_uid, user.pw_gid
        self.image = os.environ['RESOLVER_IMAGE']
        if not re.fullmatch(r'(?:[a-z0-9./:_-]+@)?sha256:[a-f0-9]{64}', self.image):
            raise ValueError('Use an immutable resolver image')
        self.lock = asyncio.Lock()
        self.start_slots = asyncio.Semaphore(2)
        self.active = {}
        self.requests = set()
        self.stopping = False

    async def retire(self, key, *, uncertain=False):
        if not ID.fullmatch(key):
            raise ValueError('Invalid resolver ID')
        code = 0
        if uncertain:
            status, names = await docker('ps', '-a', '--filter', 'label=' + LABEL, '--format', '{{.Names}}')
            if status:
                raise OSError('Cannot inventory resolvers')
        if not uncertain or PREFIX + key in names.splitlines():
            code, _ = await docker('stop', '-t', '4', PREFIX + key, timeout=9)
        if code:
            status, names = await docker('ps', '-a', '--filter', 'label=' + LABEL, '--format', '{{.Names}}')
            if status or PREFIX + key in names.splitlines():
                raise OSError('Could not retire resolver')
        bridge = RUNTIME / 'work' / key
        # Only remove our socket and an empty runtime directory. Never walk
        # member-controlled trees or touch the persistent authorization store.
        if bridge.exists() and stat.S_ISDIR(bridge.lstat().st_mode):
            path = bridge / 'resolver.sock'
            if not path.is_symlink() and path.is_socket():
                path.unlink(missing_ok=True)
            try:
                bridge.rmdir()
            except OSError:
                pass

    async def stop(self, key):
        entry = self.active.get(key)
        # After a lost launch or stop response, the name alone doesn't prove
        # ownership. Check the member label again before retrying.
        await self.retire(key, uncertain=bool(entry and entry['failed']))
        async with self.lock:
            if self.active.get(key) is entry:
                self.active.pop(key, None)

    def schedule_stop(self, key):
        # Called under the lock. Keep both the name and capacity reserved until
        # Docker confirms removal. Disconnecting a waiter must not cancel it.
        entry = self.active[key]
        if 'retiring' not in entry:
            entry['retiring'] = asyncio.create_task(self.stop_idle(key, entry))
        return entry['retiring']

    async def stop_idle(self, key, entry):
        try:
            await self.stop(key)
            return True
        except (OSError, asyncio.TimeoutError):
            logging.warning('Member resolver cleanup failed, will retry')
            return False
        finally:
            async with self.lock:
                if self.active.get(key) is entry:
                    entry['failed'] = True
                    entry['last'] = time.monotonic()
                    del entry['retiring']

    def free_slot(self):
        # Share pending evictions instead of stopping one resolver per waiter.
        pending = [r['retiring'] for r in self.active.values() if 'retiring' in r]
        if pending:
            return pending
        oldest = min(((r['last'], k) for k, r in self.active.items()
                      if not r['users'] and r['ready'].done()), default=None)
        if not oldest or time.monotonic() - oldest[0] < 15:
            raise OSError('At capacity')
        return [self.schedule_stop(oldest[1])]

    async def cleanup(self):
        # On shutdown the request and reaper tasks have left. Join their
        # shielded work before doing a final inventory.
        await asyncio.gather(*(r['retiring'] for r in self.active.values() if 'retiring' in r))
        status, names = await docker('ps', '-a', '--filter', 'label=' + LABEL, '--format', '{{.Names}}')
        if status:
            raise OSError('Cannot inventory resolvers')
        keys = [n[len(PREFIX):] for n in names.splitlines() if n.startswith(PREFIX) and ID.fullmatch(n[len(PREFIX):])]
        await asyncio.gather(*(self.stop(key) for key in keys))

    async def start(self, key, bridge):
        state = STATE / key
        directory(state, self.uid, self.gid)
        directory(bridge, self.uid, self.gid)
        path = bridge / 'resolver.sock'
        if path.is_socket():
            path.unlink()
        if path.is_symlink() or path.exists():
            raise OSError('Invalid resolver socket')
        release = ROOT.resolve(strict=True)
        result, _ = await docker(
            'run', '--detach', '--rm', '--pull', 'never', '--label', LABEL, '--name', PREFIX + key,
            '--network', 'bridge', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
            '--log-driver', 'none', '--read-only', '--tmpfs', '/tmp:rw,nosuid,nodev,noexec,size=32m',
            '--pids-limit', '72', '--memory', '240m', '--cpus', '0.65',
            '--user', f'{self.uid}:{self.gid}', '--workdir', '/state',
            '--env', 'HOME=/state', '--env', 'GOMAXPROCS=2', '--env', 'GOMEMLIMIT=110MiB',
            '--volume', f'{release}/bin/private/music-dl:/usr/local/bin/music-dl:ro',
            '--volume', f'{release}/deploy/private_bridge.py:/app/bridge.py:ro',
            '--volume', f'{state}:/state:rw', '--volume', f'{bridge}:/bridge:rw',
            self.image, 'python3', '-IB', '/app/bridge.py')
        if result:
            raise OSError('Resolver unavailable')
        for _ in range(70):
            await asyncio.sleep(.08)
            if path.is_socket() and not path.is_symlink():
                return
        raise OSError('Resolver timeout')

    async def launch(self, key, bridge):
        async with self.start_slots:
            try:
                await self.start(key, bridge)
            except (OSError, asyncio.TimeoutError, asyncio.CancelledError):
                # A detached run may succeed even when its response is lost.
                # Finish retiring this launch before another can use its name.
                entry = self.active.get(key)
                if entry and entry['ready'] is asyncio.current_task():
                    entry['failed'] = True
                await self.retire(key, uncertain=True)
                if self.active.get(key, {}).get('ready') is asyncio.current_task():
                    self.active.pop(key)
                raise

    async def acquire(self, key):
        if not ID.fullmatch(key):
            raise OSError('Invalid resolver request')
        bridge = RUNTIME / 'work' / key
        path = bridge / 'resolver.sock'
        while True:
            async with self.lock:
                if self.stopping:
                    raise OSError('Resolver shutting down')
                entry = self.active.get(key)
                if entry and ('retiring' in entry or entry['failed']):
                    if entry['users'] or not entry['ready'].done():
                        raise OSError('Resolver unavailable')
                    pending = [self.schedule_stop(key)]
                elif not entry and len(self.active) >= MAX_ACTIVE:
                    pending = self.free_slot()
                else:
                    if not entry:
                        entry = {'ready': asyncio.create_task(self.launch(key, bridge)),
                                 'users': 0, 'last': time.monotonic(), 'failed': False}
                        # A launch can finish after every caller has disconnected.
                        entry['ready'].add_done_callback(lambda task: None if task.cancelled() else task.exception())
                        self.active[key] = entry
                    entry['users'] += 1
                    break
            # A slow stop must not hide a slot that already became available.
            # asyncio.wait also leaves shared stops running if we disconnect.
            while pending:
                done, pending = await asyncio.wait(pending, return_when=asyncio.FIRST_COMPLETED)
                if any(task.result() for task in done):
                    break
            else:
                raise OSError('Resolver cleanup pending')
        try:
            await asyncio.shield(entry['ready'])
            if not path.is_socket() or path.is_symlink():
                raise OSError('Invalid resolver socket')
            return await asyncio.open_unix_connection(path)
        except BaseException as exc:
            entry['users'] -= 1
            entry['last'] = time.monotonic()
            ready = entry['ready']
            if ready.done() and (ready.cancelled() or ready.exception() is not None):
                entry['failed'] = True
            elif isinstance(exc, (ConnectionRefusedError, FileNotFoundError)) or (
                    isinstance(exc, OSError) and (not path.is_socket() or path.is_symlink())):
                entry['failed'] = True
            raise

    async def reap(self):
        while True:
            await asyncio.sleep(20)
            async with self.lock:
                now = time.monotonic()
                pending = [self.schedule_stop(key) for key, entry in self.active.items()
                           if not entry['users'] and entry['ready'].done()
                           and (entry['failed'] or now - entry['last'] >= IDLE_SECONDS)]
            await asyncio.gather(*(asyncio.shield(task) for task in pending))

    async def accept(self, reader, writer):
        if len(self.requests) >= 128:
            writer.close()
            return
        task = asyncio.current_task()
        self.requests.add(task)
        remote, pipes = None, []
        try:
            lead = await asyncio.wait_for(reader.readexactly(33), 2)
            if not re.fullmatch(rb'[0-9a-f]{32}\n', lead):
                return
            key = lead[:32].decode('ascii')
            incoming, remote = await self.acquire(key)
            pipes = [asyncio.create_task(pipe(reader, remote)), asyncio.create_task(pipe(incoming, writer, timeout=90))]
            done, _ = await asyncio.wait(pipes, return_when=asyncio.FIRST_COMPLETED)
            if pipes[1] not in done:
                pipes[0].result()
                remote.write_eof()
                await pipes[1]
        except (OSError, asyncio.IncompleteReadError, asyncio.TimeoutError):
            if remote is None:
                writer.write(b'HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
                try:
                    await asyncio.wait_for(writer.drain(), 2)
                except (OSError, asyncio.TimeoutError):
                    pass
        finally:
            for job in pipes:
                job.cancel()
            await asyncio.gather(*pipes, return_exceptions=True)
            if remote is not None:
                remote.close()
                entry = self.active[key]
                entry['users'] -= 1
                entry['last'] = time.monotonic()
            writer.close()
            self.requests.discard(task)


async def pipe(reader, writer, timeout=None):
    # A GET request can be idle for the entire duration of a streaming
    # response. Only the response direction has an idle read deadline.
    while data := await asyncio.wait_for(reader.read(65536), timeout):
        writer.write(data)
        await asyncio.wait_for(writer.drain(), 60)


async def main():
    os.umask(0o077)
    group = grp.getgrnam('dmusic').gr_gid
    os.chown(RUNTIME, 0, group)
    RUNTIME.chmod(0o750)
    directory(RUNTIME / 'work', 0, 0)
    directory(STATE, 0, 0)
    socket = RUNTIME / 'resolve.sock'
    if socket.is_socket():
        socket.unlink()
    runtime = Runtime()
    await runtime.cleanup()
    shutdown = asyncio.Event()
    for sig in (signal.SIGINT, signal.SIGTERM):
        asyncio.get_running_loop().add_signal_handler(sig, shutdown.set)
    server = await asyncio.start_unix_server(runtime.accept, path=socket, backlog=96)
    os.chown(socket, 0, group)
    socket.chmod(0o660)
    reaper = asyncio.create_task(runtime.reap())
    stop = asyncio.create_task(shutdown.wait())
    async with server:
        await asyncio.wait([reaper, stop], return_when=asyncio.FIRST_COMPLETED)
    runtime.stopping = True
    reaper.cancel()
    for task in list(runtime.requests):
        task.cancel()
    await asyncio.gather(reaper, *runtime.requests, return_exceptions=True)
    await asyncio.gather(*(e['ready'] for e in runtime.active.values()), return_exceptions=True)
    await runtime.cleanup()
    if not shutdown.is_set():
        raise RuntimeError('Resolver supervisor stopped')


if __name__ == '__main__':
    asyncio.run(main())
