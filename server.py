import http.server
import socketserver
import os
import re
import sys
import urllib.parse

# Puerto configurable: `python server.py 8001`. Por defecto 8080 (el 8000 lo usa otro proyecto).
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

# Leer .env y extraer claves de Supabase
env_path = os.path.join(os.path.dirname(__file__), '.env')
supabase_url = ''
supabase_anon_key = ''

if os.path.exists(env_path):
    with open(env_path, 'r') as f:
        for line in f:
            line = line.strip()
            if line.startswith('NEXT_PUBLIC_SUPABASE_URL='):
                supabase_url = line.split('=', 1)[1]
            elif line.startswith('NEXT_PUBLIC_SUPABASE_ANON_KEY='):
                supabase_anon_key = line.split('=', 1)[1]

# Generar config.js dinámicamente
config_js = f"""window.SUPABASE_CONFIG = {{
    URL: "{supabase_url}",
    KEY: "{supabase_anon_key}"
}};
"""

with open('public/config.js', 'w') as f:
    f.write(config_js)

print(f"Supabase URL: {supabase_url[:30]}...")
print(f"Supabase Anon Key: {supabase_anon_key[:30]}...")
print(f"Config written to public/config.js")
print(f"Server running at http://localhost:{PORT}")


class MyHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory='.', **kwargs)

    def do_GET(self):
        if self.path.split('?', 1)[0] in ('/dashboard.html', '/public/dashboard.html'):
            self.send_response(302)
            self.send_header('Location', '/')
            self.end_headers()
            return
        super().do_GET()

    def send_head(self):
        path = urllib.parse.unquote(self.path.split('?', 1)[0])
        if any(part.startswith('.') for part in path.split('/') if part):
            self.send_error(404, 'File not found')
            return None
        if path not in ('/', '/index.html') and not path.startswith('/public/'):
            self.send_error(404, 'File not found')
            return None
        return super().send_head()

    def list_directory(self, path):
        # Sin listado de directorios: evita enumerar archivos del proyecto
        self.send_error(404, 'File not found')
        return None

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
# Solo loopback: el servidor de desarrollo no debe quedar expuesto a la LAN
with socketserver.TCPServer(("127.0.0.1", PORT), MyHandler) as httpd:
    httpd.serve_forever()
