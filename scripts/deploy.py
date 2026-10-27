# -*- coding: utf-8 -*-

"""
Script de Despliegue a Producción (Vercel)
Versión: 1.0.0

El script crea public/config.js usando las variables de entorno SUPABASE_URL y SUPABASE_ANON_KEY.
Se ejecuta como buildCommand en vercel.py durante el despliegue en Vercel.
"""

import os
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
)


def create_config_js():
    """Crea public/config.js desde variables de entorno."""
    supabase_url = os.environ.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_ANON_KEY")

    if not supabase_url or not supabase_key:
        logging.warning("Variables de Supabase no encontradas en el entorno")
        print("[WARN] SUPABASE_URL o SUPABASE_ANON_KEY no configuradas")
        return False

    config_content = (
        "// Configuración de Supabase - GENERADO AUTOMÁTICAMENTE por Vercel\n"
        "window.SUPABASE_CONFIG = {\n"
        f'    URL: "{supabase_url}",\n'
        f'    KEY: "{supabase_key}"\n'
        "};\n"
    )

    os.makedirs("public", exist_ok=True)
    config_path = os.path.join("public", "config.js")
    with open(config_path, "w", encoding="utf-8") as f:
        f.write(config_content)

    logging.info("✅ public/config.js generado")
    print(f"[OK] public/config.js generado ({config_path})")
    return True


if __name__ == "__main__":
    create_config_js()
