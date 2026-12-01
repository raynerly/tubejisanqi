#!/usr/bin/env python3
"""启动局域网管材计算器，并动态生成本机地址的二维码。"""
import io
import os
import re
import socket
import subprocess
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

try:
    from reportlab.graphics.barcode.qr import QrCodeWidget
    from PIL import Image, ImageDraw
except ImportError:
    raise SystemExit('缺少二维码依赖。请执行：python3 -m pip install reportlab pillow')

os.chdir(Path(__file__).resolve().parent)
PORT = 8765

def local_ip():
    try:
        return subprocess.check_output(['ipconfig', 'getifaddr', 'en0'], text=True, stderr=subprocess.DEVNULL).strip() or None
    except (OSError, subprocess.CalledProcessError):
        pass
    try:
        output = subprocess.check_output(['ifconfig', 'en0'], text=True, stderr=subprocess.DEVNULL)
        match = re.search(r'\binet (\d+\.\d+\.\d+\.\d+)', output)
        if match:
            return match.group(1)
    except (OSError, subprocess.CalledProcessError):
        pass
    # 仅查询路由选择，不发送数据。
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(('192.168.31.1', 80))
            return s.getsockname()[0]
        except OSError:
            return None

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path not in ('/', '/index.html', '/style.css', '/app.js', '/qr-code.png', '/local-qr.png'):
            self.send_error(404)
            return
        if path == '/local-qr.png':
            ip = local_ip()
            if not ip:
                self.send_error(503, 'No local network address')
                return
            url = f'http://{ip}:{PORT}/'
            code = QrCodeWidget(url, barLevel='M')
            code.qr.make()
            n, scale, border = code.qr.getModuleCount(), 10, 4
            image = Image.new('RGB', ((n + 2 * border) * scale,) * 2, 'white')
            draw = ImageDraw.Draw(image)
            for y, row in enumerate(code.qr.modules):
                for x, dark in enumerate(row):
                    if dark:
                        draw.rectangle(((x + border)*scale, (y + border)*scale,
                                        (x + border + 1)*scale - 1, (y + border + 1)*scale - 1), fill='black')
            out = io.BytesIO()
            image.save(out, format='PNG')
            data = out.getvalue()
            self.send_response(200)
            self.send_header('Content-Type', 'image/png')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

if __name__ == '__main__':
    ip = local_ip()
    if not ip:
        raise SystemExit('未找到局域网地址，请先连接 Wi-Fi。')
    try:
        server = ThreadingHTTPServer(('0.0.0.0', PORT), Handler)
    except OSError as e:
        raise SystemExit(f'无法启动本地服务（端口 {PORT}）：{e}')
    url = f'http://{ip}:{PORT}/'
    print(f'本地访问地址：{url}\n请将手机与电脑连接到同一 Wi-Fi，然后扫描页面中的二维码。\n保持此窗口打开；按 Control+C 结束服务。', flush=True)
    threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
