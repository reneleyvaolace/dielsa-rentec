import http.server
import socketserver
import os
import re

PORT = 8000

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

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", PORT), MyHandler) as httpd:
    httpd.serve_forever()
