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

    def simulated_resolvers(self):
        """Drive the real supervisor using a clock, Docker CLI and socket substitutes."""
        live, runs, stops = set(), [], []
        clock = SimpleNamespace(now=0)
        clock.monotonic = lambda: clock.now
        tick, sleeping = asyncio.Event(), asyncio.Event()
        sleep = asyncio.sleep
        async def delay(seconds):
            if seconds == 20:
                sleeping.set()
                await tick.wait()
                tick.clear()
            else:
                await sleep(0)
        async def docker(command, *args, **kwargs):
            if command == 'ps':
                return 0, '\n'.join(members.PREFIX + k for k in live)
            if command == 'run':
                key = args[args.index('--name')+1][len(members.PREFIX):]
                self.assertNotIn(key, live, 'duplicate launch')
                self.assertLess(len(live), members.MAX_ACTIVE, 'capacity exceeded')
                runs.append(key)
                live.add(key)
            else:
                self.assertEqual(command, 'stop')
                key = args[-1][len(members.PREFIX):]
                stops.append(key)
                if await env.block_stop(key):
                    return 1, ''
                live.discard(key)
            return 0, ''
        async def connect(path):
            self.assertIn(path.parent.name, live)
            response = asyncio.StreamReader()
            response.feed_eof()
            return response, SimpleNamespace(write_eof=lambda: None, close=lambda: None)
        self.stub(patch.object(members, 'directory', lambda path, *_: path.mkdir(exist_ok=True)))
        self.stub(patch.object(members, 'time', clock))
        self.stub(patch.object(asyncio, 'sleep', delay))
        self.stub(patch.object(members, 'docker', docker))
        self.stub(patch.object(Path, 'is_socket', lambda path: path.parent.name in live))
        self.stub(patch.object(asyncio, 'open_unix_connection', connect, create=True))
        env = SimpleNamespace(live=live, runs=runs, stops=stops, clock=clock, tick=tick, docker=docker,
                              sleeping=sleeping, block_stop=AsyncMock(return_value=False))
        return env

    def pause_stop(self, env):
        entered, release = asyncio.Event(), asyncio.Event()
        async def slow_stop(key):
            entered.set()
            await release.wait()
        env.block_stop = slow_stop
        return entered, release

    async def request(self, key):
        request = asyncio.StreamReader()
        request.feed_data((key + '\n').encode())
        request.feed_eof()
        writer = SimpleNamespace(write=self.fail, close=lambda: None)
        await self.runtime.accept(request, writer)

    async def test_idle_stop_failure_is_isolated_and_retried_next_round(self):
        env = self.simulated_resolvers()
        timeout, other, busy = 'b' * 32, 'c' * 32, 'd' * 32
        await self.request(self.key)
        await self.request(timeout)
        await self.request(other)
        await self.runtime.acquire(busy)
        env.clock.now += members.IDLE_SECONDS
        env.block_stop.side_effect = [True, asyncio.TimeoutError(), False, False, False]
        reap = asyncio.create_task(self.runtime.reap())
        try:
            await asyncio.wait_for(env.sleeping.wait(), 1)
            with self.assertLogs(level='WARNING') as logs:
                for expected in ({self.key, timeout, busy}, {busy}):
                    env.sleeping.clear()
                    env.tick.set()
                    await asyncio.wait_for(env.sleeping.wait(), 1)
                    self.assertEqual(env.live, expected)
                    await self.request(busy)
            self.assertEqual(len(logs.output), 2)
            self.assertNotIn(self.key, ''.join(logs.output))
            self.assertNotIn(timeout, ''.join(logs.output))
            self.assertEqual(env.stops.count(self.key), 2)
            self.assertEqual(env.stops.count(timeout), 2)
            self.assertNotIn(busy, env.stops)
        finally:
            reap.cancel()
            await asyncio.gather(reap, return_exceptions=True)

    async def test_idle_stop_blocks_only_reuse_of_the_same_name(self):
        env = self.simulated_resolvers()
        busy, fresh = 'b' * 32, 'c' * 32
        await self.request(self.key)
        await self.runtime.acquire(busy)
        env.clock.now += members.IDLE_SECONDS
        entered, release = self.pause_stop(env)
        reap = asyncio.create_task(self.runtime.reap())
        env.tick.set()
        waiting = []
        try:
            await asyncio.wait_for(entered.wait(), 1)
            waiting = [asyncio.create_task(self.request(self.key)) for _ in range(2)]
            await asyncio.wait_for(self.request(busy), 1)
            await asyncio.wait_for(self.request(fresh), 1)
            self.assertFalse(any(job.done() for job in waiting))
            waiting[0].cancel()
            with self.assertRaises(asyncio.CancelledError):
                await waiting[0]
            release.set()
            await asyncio.wait_for(waiting[1], 1)
            self.assertEqual(env.stops, [self.key])
            self.assertEqual(env.runs, [self.key, busy, fresh, self.key])
        finally:
            release.set()
            for job in (reap, *waiting):
                job.cancel()
            await asyncio.gather(reap, *waiting, return_exceptions=True)

    async def test_cold_requests_share_one_eviction_even_if_the_initiator_leaves(self):
        env = self.simulated_resolvers()
        other, busy, cold = 'b' * 32, 'c' * 32, 'd' * 32
        self.stub(patch.object(members, 'MAX_ACTIVE', 3))
        await self.request(self.key)
        await self.request(other)
        await self.runtime.acquire(busy)
        env.clock.now += 16
        entered, release = self.pause_stop(env)
        first = asyncio.create_task(self.request(cold))
        await asyncio.wait_for(entered.wait(), 1)
        second = asyncio.create_task(self.request(cold))
        try:
            await asyncio.wait_for(self.request(busy), 1)
            first.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await first
            self.assertNotIn(cold, env.live)
            release.set()
            await asyncio.wait_for(second, 1)
            self.assertEqual(env.stops, [self.key])
            self.assertEqual(env.live, {other, busy, cold})
        finally:
            release.set()
            for job in (first, second):
                job.cancel()
            await asyncio.gather(first, second, return_exceptions=True)

    async def test_next_member_can_use_the_first_slot_that_finishes_cleaning(self):
        env = self.simulated_resolvers()
        other, fresh = 'b' * 32, 'c' * 32
        self.stub(patch.object(members, 'MAX_ACTIVE', 2))
        await self.request(self.key)
        await self.request(other)
        env.clock.now += members.IDLE_SECONDS
        started = asyncio.Queue()
        gates = {k: asyncio.Event() for k in (self.key, other)}
        async def slow_stop(key):
            started.put_nowait(key)
            await gates[key].wait()
        env.block_stop = slow_stop
        reap = asyncio.create_task(self.runtime.reap())
        env.tick.set()
        try:
            for _ in gates:
                await asyncio.wait_for(started.get(), 1)
            waiting = asyncio.create_task(self.runtime.acquire(fresh))
            await asyncio.sleep(0)
            gates[other].set()
            await asyncio.wait_for(waiting, 1)
            self.assertEqual(env.live, {self.key, fresh})
        finally:
            for gate in gates.values():
                gate.set()
            reap.cancel()
            await asyncio.gather(reap, return_exceptions=True)

    async def test_ambiguous_launch_failure_rechecks_ownership_before_stopping(self):
        env = self.simulated_resolvers()
        # A failed 'run' might be a name collision. If the first inventory
        # times out, the next attempt still needs proof of the member label.
        commands = []
        async def collision(command, *args, **kwargs):
            commands.append(command)
            if len(commands) == 1:
                return 1, ''
            if len(commands) == 2:
                raise asyncio.TimeoutError()
            return await env.docker(command, *args, **kwargs)
        self.stub(patch.object(members, 'docker', collision))
        with self.assertRaises(asyncio.TimeoutError):
            await self.runtime.acquire(self.key)
        await self.request(self.key)
        self.assertEqual(commands, ['run', 'ps', 'ps', 'run'])
        self.assertEqual(env.stops, [])

    async def test_shutdown_joins_outstanding_stop_before_final_inventory(self):
        env = self.simulated_resolvers()
        await self.request(self.key)
        env.clock.now += members.IDLE_SECONDS
        entered, release = self.pause_stop(env)
        reap = asyncio.create_task(self.runtime.reap())
        env.tick.set()
        await asyncio.wait_for(entered.wait(), 1)
        self.runtime.stopping = True
        reap.cancel()
        await asyncio.gather(reap, return_exceptions=True)
        cleanup = asyncio.create_task(self.runtime.cleanup())
        try:
            await asyncio.sleep(0)
            with self.assertRaises(OSError):
                await self.runtime.acquire('d' * 32)
            self.assertFalse(cleanup.done())
        finally:
            release.set()
            await asyncio.wait_for(cleanup, 1)
        self.assertEqual(env.stops, [self.key])
        self.assertFalse(env.live)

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
        self.assertIn(f'{release}/bin/private/music-dl:/usr/local/bin/music-dl:ro', mounts)
        self.assertIn(f'{release}/deploy/private_bridge.py:/app/bridge.py:ro', mounts)

    async def test_web_restart_is_independent_and_stale_owner_names_are_reclaimed(self):
        deploy = Path(members.__file__).parent
        for role in ('owner','members','source'):
            text = (deploy / ('donson-music-' + role + '.service')).read_text()
            self.assertNotIn('PartOf=donson-music.service', text)
        owner = (deploy / 'donson-music-owner.service').read_text()
        self.assertIn('ExecStartPre=-/usr/bin/docker rm donson-music-owner', owner)

    def test_private_resolver_does_not_replace_the_shared_guest_program(self):
        deploy = Path(members.__file__).parent
        owner = (deploy / 'donson-music-owner.service').read_text()
        guest = (deploy / 'donson-music-source.service').read_text()
        self.assertIn('/current/bin/private/music-dl:/usr/local/bin/music-dl:ro', owner)
        self.assertIn('/current/bin/music-dl web', guest)
        self.assertNotIn('/bin/private/', guest)


if __name__ == '__main__':
    unittest.main(verbosity=2)
