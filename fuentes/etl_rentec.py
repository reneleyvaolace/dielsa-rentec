import pandas as pd
import numpy as np

def procesar_excel_rentec(excel_path):
    print(f"📖 Leyendo archivo: {excel_path}...")
    
    df_raw = pd.read_excel(excel_path, header=None)
    df_data = df_raw.iloc[4:].copy()
    
    tiendas_procesadas = []
    equipos_instalados = []
    equipos_retirados = []
    
    for idx, row in df_data.iterrows():
        cr = str(row[3]).strip() if pd.notna(row[3]) else None
        
        if not cr or cr == 'nan' or cr == 'CR':
            continue
            
        region = str(row[1]).strip() if pd.notna(row[1]) else ''
        plaza = str(row[2]).strip() if pd.notna(row[2]) else ''
        tienda = str(row[4]).strip() if pd.notna(row[4]) else ''
        energia = str(row[5]).strip() if pd.notna(row[5]) else ''
        estatus = str(row[6]).strip() if pd.notna(row[6]) else 'NO EMPEZADA'
        
        fecha_inst = row[7]
        if pd.notna(fecha_inst):
            try:
                # Fijamos dayfirst=True para evitar el UserWarning de fechas
                fecha_inst = pd.to_datetime(fecha_inst, dayfirst=True).strftime('%Y-%m-%d')
            except:
                fecha_inst = None
        else:
            fecha_inst = None

        tiendas_procesadas.append({
            'region': region,
            'plaza': plaza,
            'cr': cr,
            'tienda': tienda,
            'energia': energia,
            'estatus_servicio': estatus,
            'fecha_atencion': fecha_inst
        })
        
        # UPS Instalado
        if pd.notna(row[8]) or pd.notna(row[9]):
            equipos_instalados.append({
                'cr_sitio': cr,
                'tipo_equipo': 'UPS',
                'descripcion': str(row[8]) if pd.notna(row[8]) else '',
                'numero_serie': str(row[9]) if pd.notna(row[9]) else '',
                'placa_activo_fijo': str(row[10]) if pd.notna(row[10]) else '',
                'observaciones': str(row[11]) if pd.notna(row[11]) else ''
            })
            
        # Regulador Instalado
        if pd.notna(row[12]) or pd.notna(row[13]):
            equipos_instalados.append({
                'cr_sitio': cr,
                'tipo_equipo': 'REGULADOR',
                'descripcion': str(row[12]) if pd.notna(row[12]) else '',
                'numero_serie': str(row[13]) if pd.notna(row[13]) else '',
                'placa_activo_fijo': str(row[14]) if pd.notna(row[14]) else '',
                'observaciones': str(row[15]) if pd.notna(row[15]) else ''
            })

        # UPS Retirados (1 a 5)
        for i in range(5):
            col_base = 16 + (i * 4)
            if pd.notna(row[col_base]) or pd.notna(row[col_base + 1]):
                equipos_retirados.append({
                    'cr_sitio': cr,
                    'tipo_equipo': 'UPS',
                    'descripcion': str(row[col_base]) if pd.notna(row[col_base]) else '',
                    'numero_serie': str(row[col_base + 1]) if pd.notna(row[col_base + 1]) else '',
                    'placa_activo_fijo': str(row[col_base + 2]) if pd.notna(row[col_base + 2]) else '',
                    'condicion': str(row[col_base + 3]) if pd.notna(row[col_base + 3]) else 'Retirado'
                })

        # Reguladores Retirados (1 a 2)
        for i in range(2):
            col_base = 36 + (i * 4)
            if col_base + 1 < len(row) and (pd.notna(row[col_base]) or pd.notna(row[col_base + 1])):
                equipos_retirados.append({
                    'cr_sitio': cr,
                    'tipo_equipo': 'REGULADOR',
                    'descripcion': str(row[col_base]) if pd.notna(row[col_base]) else '',
                    'numero_serie': str(row[col_base + 1]) if pd.notna(row[col_base + 1]) else '',
                    'placa_activo_fijo': str(row[col_base + 2]) if pd.notna(row[col_base + 2]) else '',
                    'condicion': str(row[col_base + 3]) if pd.notna(row[col_base + 3]) else 'Retirado'
                })

    df_tiendas = pd.DataFrame(tiendas_procesadas)
    df_inst = pd.DataFrame(equipos_instalados)
    df_ret = pd.DataFrame(equipos_retirados)

    df_tiendas.to_csv('sitios_tiendas_limpio.csv', index=False, encoding='utf-8-sig')
    df_inst.to_csv('equipos_instalados_limpio.csv', index=False, encoding='utf-8-sig')
    df_ret.to_csv('equipos_retirados_limpio.csv', index=False, encoding='utf-8-sig')

    print("✅ Mapeo completado con éxito:")
    print(f" - {len(df_tiendas)} tiendas guardadas en 'sitios_tiendas_limpio.csv'")
    print(f" - {len(df_inst)} equipos instalados guardados en 'equipos_instalados_limpio.csv'")
    print(f" - {len(df_ret)} equipos retirados guardados en 'equipos_retirados_limpio.csv'")

    # Retornar los DataFrames para usarlos fuera de la función
    return df_tiendas, df_inst, df_ret

if __name__ == '__main__':
    df_tiendas, df_inst, df_ret = procesar_excel_rentec('Rene google form.xlsx')
    
    # OPCIONAL: Sincronización a Supabase
    # from supabase import create_client
    # SUPABASE_URL = "https://tu-proyecto.supabase.co"
    # SUPABASE_KEY = "tu-service-role-key"
    # supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    # supabase.table('sitios_tiendas').upsert(df_tiendas.to_dict(orient='records'), on_conflict='cr').execute()