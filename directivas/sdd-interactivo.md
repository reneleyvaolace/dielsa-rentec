# Protocolo de Validación Interactiva y Refinamiento de Asunciones (SDD Interactivo)

## Versión: 1.0.0 | Última actualización: 2026-10-14

## Objetivo
Garantizar que antes de escribir código, las asunciones críticas sean validadas interactivamente con el usuario, reduciendo re-trabajo y alineando expectativas.

## Protocolo

### 1. Fase de Descubrimiento (Obligatoria antes de cualquier directiva técnica)
- Identificar todas las asunciones implícitas en el request del usuario
- Clasificar por criticidad: **Crítica** (cambia arquitectura), **Alta** (cambia lógica de negocio), **Media** (cambia UX/UI), **Baja** (estética/preferencia)
- Para cada asunción Crítica/Alta: formular pregunta concreta con opciones claras

### 2. Fase de Validación Interactiva
- Presentar preguntas al usuario **una por una** o en lote si son independientes
- Usar formato: "Asunción: [descripción]. ¿Confirmas [opción A] o prefieres [opción B]?"
- Registrar respuesta en `learning.md` con formato: `DD-MM-YYYY - [Tema]: Decisión tomada - [opción elegida]`

### 3. Fase de Refinamiento
- Si el usuario introduce nueva información: volver a Fase 1 para esa área
- Si hay conflicto entre asunciones: escalar al usuario con trade-offs claros
- Documentar decisión final en directiva correspondiente

### 4. Fase de Compromiso (Definition of Ready)
- Solo proceder a código cuando:
  - [ ] 0 asunciones Críticas sin validar
  - [ ] 0 asunciones Altas sin validar
  - [ ] Directiva creada/actualizada en `directivas/`
  - [ ] `learning.md` actualizado con decisiones

## Triggers de Validación Obligatoria
- Nuevo stack tecnológico
- Cambio en modelo de datos
- Nueva regla de negocio
- Integración externa nueva
- Cambio en permisos/roles
- Decisión de deployment/hosting

## Historial de Aprendizaje
- **2026-10-14**: Protocolo creado como parte de inicialización del sistema.