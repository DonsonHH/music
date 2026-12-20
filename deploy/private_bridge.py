"""Run in an isolated network namespace. No host TCP listener or published port."""
import asyncio
import os
import signal
from pathlib import Path

SOCKET = Path('/bridge/resolver.sock')
RESPONSE_IDLE = 90
DRAIN_TIMEOUT = 60


async def pipe(reader, writer, timeout=None):
    # No total deadline on audio streams. A request can be silent while its
    # response flows. Only the response direction has an idle read timeout.
    while data := await asyncio.wait_for(reader.read(65536), timeout):
        writer.write(data)
        await asyncio.wait_for(writer.drain(), DRAIN_TIMEOUT)


async def accept(client, out):
    remote = None
    tasks = []
    try:
        incoming, remote = await asyncio.open_connection('127.0.0.1', 37784)
        tasks = [asyncio.create_task(pipe(client, remote)),
                 asyncio.create_task(pipe(incoming, out, RESPONSE_IDLE))]
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        if tasks[1] not in done:
            # Request EOF is a half-close. Keep the return path alive.
            tasks[0].result()
            remote.write_eof()
            await tasks[1]
    except (OSError, asyncio.TimeoutError):
        pass
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        if remote:
            remote.close()
        out.close()


async def main():
    os.umask(0o077)
    Path('/state/data/downloads').mkdir(mode=0o700, parents=True, exist_ok=True)
    resolver = await asyncio.create_subprocess_exec(
        '/usr/local/bin/music-dl', 'web', '--desktop', '--no-browser', '--port', '37784',
        stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL)
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, resolver.terminate)
    # Publish the socket only after the local daemon has started accepting HTTP.
    for _ in range(100):
        if resolver.returncode is not None:
            return resolver.returncode
        try:
            _, ready = await asyncio.open_connection('127.0.0.1', 37784)
            ready.close()
            await ready.wait_closed()
            break
        except OSError:
            await asyncio.sleep(.04)
    else:
        resolver.terminate()
        await resolver.wait()
        return 1
    if SOCKET.is_socket():
        SOCKET.unlink()
    server = await asyncio.start_unix_server(accept, path=SOCKET, backlog=64)
    SOCKET.chmod(0o660)
    async with server:
        return await resolver.wait()


if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
