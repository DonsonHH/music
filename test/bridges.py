"""Local socket regressions. Docker and the fixed resolver port are never used."""
import asyncio
from contextlib import ExitStack
import os
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch, AsyncMock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'deploy'))
if sys.platform == 'win32':
    for module in ('pwd', 'grp'):
        sys.modules[module] = SimpleNamespace()
import members
import private_bridge


class Bridges(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.key = 'a' * 32
        stack = ExitStack()
        self.addCleanup(stack.close)
        self.stub = stack.enter_context
        for key, val in [('RUNTIME', self.base), ('STATE', self.base / 'state')]:
            self.stub(patch.object(members, key, val))
        (self.base / 'work').mkdir()
        members.STATE.mkdir()
        self.work = self.base / 'work' / self.key
        self.stub(patch.dict(os.environ, RESOLVER_IMAGE='sha256:' + '1' * 64))
        with patch.object(members.pwd, 'getpwnam', create=True, return_value=SimpleNamespace(pw_uid=1, pw_gid=1)):
            self.runtime = members.Runtime()

    async def listener(self, callback):
        s = await asyncio.start_server(callback, '127.0.0.1', 0)
        self.addCleanup(s.wait_closed)
        self.addCleanup(s.close)
        return s.sockets[0].getsockname()[1]

    async def half_close(self, supervisor):
        async def slow_reply(reader, writer):
            try:
                if await reader.readexactly(4) == b'ping':
                    await asyncio.sleep(.04)
                    writer.write(b'pong')
                    await writer.drain()
            finally:
                writer.close()
        connect = asyncio.open_connection
        port = await self.listener(slow_reply)
        if supervisor:
            async def borrow(key):
                self.runtime.active[key] = {'users': 1}
                return await connect('127.0.0.1', port)
            self.runtime.acquire = borrow
            callback = self.runtime.accept
        else:
            async def backend(*_):
                return await connect('127.0.0.1', port)
            self.stub(patch.object(asyncio, 'open_connection', backend))
            callback = private_bridge.accept
        public = await self.listener(callback)
        reader, writer = await connect('127.0.0.1', public)
        try:
            writer.write(((self.key + '\n').encode() if supervisor else b'') + b'ping')
            await writer.drain()
            writer.write_eof()
            self.assertEqual(await asyncio.wait_for(reader.read(), 2), b'pong')
        finally:
            writer.close()

    async def test_owner_half_close_keeps_streaming_response(self):
        await self.half_close(False)

    async def test_member_half_close_keeps_streaming_response(self):
        await self.half_close(True)

    async def test_private_response_closes_after_idle_or_stalled_drain(self):
        self.stub(patch.object(private_bridge, 'RESPONSE_IDLE', .06, create=True))
        self.stub(patch.object(private_bridge, 'DRAIN_TIMEOUT', .06, create=True))
        for payload in (b'', b'pending'):
            request, response = asyncio.StreamReader(), asyncio.StreamReader()
            request.feed_eof()
            if payload:
                response.feed_data(payload)
            events = []
            remote = SimpleNamespace(write_eof=lambda: events.append('fin'), close=lambda: events.append('backend'))
            client = SimpleNamespace(write=lambda data: events.append(data), drain=asyncio.Event().wait,
                                     close=lambda: events.append('client'))
            with patch.object(asyncio, 'open_connection', AsyncMock(return_value=(response, remote))):
                await asyncio.wait_for(private_bridge.accept(request, client), 1)
            self.assertIn('fin', events)
            if payload:
                self.assertIn(payload, events)
            self.assertEqual(events[-2:], ['backend', 'client'])

    async def test_cancelled_waiter_does_not_retire_a_shared_launch(self):
        started, finish = asyncio.Event(), asyncio.Event()
        async def start(*_):
            started.set()
            await finish.wait()
        self.runtime.start = start
        self.stub(patch.object(Path, 'is_socket', return_value=True))
        self.stub(patch.object(asyncio, 'open_unix_connection', AsyncMock(return_value=('r','w')), create=True))
        stop = self.stub(patch.object(self.runtime, 'stop', AsyncMock()))
        task = asyncio.create_task(self.runtime.acquire(self.key))
        await started.wait()
        task.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await task
        finish.set()
        self.assertEqual(await self.runtime.acquire(self.key), ('r','w'))
        stop.assert_not_awaited()

    async def test_transient_failure_does_not_restart_healthy_resolver(self):
        self.runtime.start = AsyncMock()
        self.stub(patch.object(Path, 'is_socket', return_value=True))
        self.stub(patch.object(asyncio, 'open_unix_connection', AsyncMock(
            side_effect=[BlockingIOError(), ('r','w')]), create=True))
        self.runtime.stop = AsyncMock()
        with self.assertRaises(BlockingIOError):
            await self.runtime.acquire(self.key)
        self.assertEqual(await self.runtime.acquire(self.key), ('r','w'))
        self.runtime.start.assert_awaited_once()
        self.runtime.stop.assert_not_awaited()

    async def test_timeout_retires_only_the_new_resolver_and_cleans_its_work_dir(self):
        self.stub(patch.object(members, 'directory', lambda path, *_: path.mkdir(exist_ok=True)))
        self.stub(patch.object(asyncio, 'sleep', AsyncMock()))
        actions = []
        async def fake_docker(*args, **_):
            actions.append(args[0])
            return (0, members.PREFIX + self.key if args[0] == 'ps' else '')
        self.stub(patch.object(members, 'docker', fake_docker))
        with self.assertRaisesRegex(OSError, 'timeout'):
            await self.runtime.acquire(self.key)
        self.assertIn('stop', actions)
        self.assertFalse(self.work.exists())
        self.assertTrue((members.STATE / self.key).exists())
        self.assertNotIn(self.key, self.runtime.active)

    async def test_unavailable_resolver_flushes_error_before_close(self):
        self.runtime.acquire = AsyncMock(side_effect=OSError('unavailable'))
        reader = asyncio.StreamReader()
        reader.feed_data((self.key + '\n').encode())
        events = []
        async def drain():
            events.append('drained')
        writer = SimpleNamespace(write=lambda data: events.append(data.split(b' ')[1]),
                                 close=lambda: events.append('closed'), drain=drain)
        await self.runtime.accept(reader, writer)
        self.assertEqual(events, [b'503', 'drained', 'closed'])

    @unittest.skipIf(sys.platform == 'win32', 'Linux release symlinks and Unix sockets')
    async def test_switch_picks_up_new_mounts_without_restarting_broker(self):
        import importlib.util
        import socket
        link = self.base / 'current'
        link.symlink_to(Path(members.__file__).resolve().parents[1])
        spec = importlib.util.spec_from_file_location('broker', link / 'deploy' / 'members.py')
        broker = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(broker)
        broker.STATE, broker.RUNTIME = members.STATE, members.RUNTIME
        with patch.object(broker.pwd, 'getpwnam', return_value=SimpleNamespace(pw_uid=1, pw_gid=1)):
            runtime = broker.Runtime()
        release = self.base / 'next'
        release.mkdir()
        link.unlink()
        link.symlink_to(release)
        broker.directory = lambda path, *_: path.mkdir(exist_ok=True)
        bound = socket.socket(socket.AF_UNIX)
        self.addCleanup(bound.close)
        mounts = []
        async def launch(*args, **_):
            mounts.extend(args)
            bound.bind(str(self.work / 'resolver.sock'))
            return 0, ''
        broker.docker = launch
        await runtime.start(self.key, self.work)
        self.assertIn(f'{release}/bin/music-dl:/usr/local/bin/music-dl:ro', mounts)
        self.assertIn(f'{release}/deploy/private_bridge.py:/app/bridge.py:ro', mounts)

    async def test_web_restart_is_independent_and_stale_owner_names_are_reclaimed(self):
        deploy = Path(members.__file__).parent
        for role in ('owner','members','source'):
            text = (deploy / ('donson-music-' + role + '.service')).read_text()
            self.assertNotIn('PartOf=donson-music.service', text)
        owner = (deploy / 'donson-music-owner.service').read_text()
        self.assertIn('ExecStartPre=-/usr/bin/docker rm donson-music-owner', owner)


if __name__ == '__main__':
    unittest.main(verbosity=2)
