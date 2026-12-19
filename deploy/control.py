"""SSH forced command for the music desktop. Accept one JSON request on stdin."""
import http.client
import json
import os
import socket
import sys


class Local(http.client.HTTPConnection):
    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.settimeout(12)
        self.sock.connect('/run/donson-music-control/admin.sock')


def main():
    if os.environ.get('SSH_ORIGINAL_COMMAND', '') != 'control':
        return 2
    body = sys.stdin.buffer.read(8193)
    if not 0 < len(body) <= 8192 or not isinstance(json.loads(body), dict):
        return 2
    conn = Local('localhost')
    try:
        conn.request('POST', '/control', body, {'Content-Type': 'application/json', 'Connection': 'close'})
        response = conn.getresponse()
        data = response.read(4 * 1024 * 1024)
        if not isinstance(json.loads(data), dict):
            return 2
        sys.stdout.buffer.write(data)
    finally:
        conn.close()
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (OSError, ValueError, http.client.HTTPException):
        raise SystemExit(1)
