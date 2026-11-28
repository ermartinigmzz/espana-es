# Buzón de opiniones

El Worker utiliza la base D1 lógica `DB`, declarada en `.openai/hosting.json`. Sites provisiona el recurso y aplica las migraciones de `drizzle/` antes de publicar. No se crea ninguna tabla durante las peticiones.

Esquema inicial: `drizzle/0000_feedback.sql`. Guarda únicamente referencia aleatoria, categoría, comentario, ruta de la página y fecha. No guarda IP, identidad, cabeceras ni conversaciones. La referencia hace idempotentes los reintentos del formulario. El acceso a los datos mantiene los permisos privados del Site.

La vista previa aplica las mismas migraciones a SQLite en `.local/feedback.sqlite`, fuera de Git. Nunca copia estos datos al despliegue. Las migraciones ya aplicadas son inmutables: los cambios futuros se añaden en archivos nuevos y en el diario.

# Caché de respuestas (Supabase)

Tabla `espana_chat_cache` en el proyecto mgzsocial. Esquema en `espana-chat-cache.sql`. Columnas: `query_hash`, `query_normalized`, `response`, `sources`, `sede_context`, `intent`, `hit_count`, `created_at`, `updated_at`. Solo `service_role` (RLS activo, sin grants a `anon`/`authenticated`). El backend usa `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` vía REST; sin secretos, Map en memoria.
