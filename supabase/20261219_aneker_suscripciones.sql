-- ============================================================================
-- Aneker · Suscripciones al Cuaderno (formulario del pie de aneker.es)
-- Mismo proyecto Supabase que TheJTool y Nagare. Ejecutar una vez en SQL Editor.
--
-- Solo escribe el backend (POST /api/suscripcion) con la clave de servicio. RLS activo y
-- sin políticas: con la clave pública nadie puede leer ni escribir esta tabla.
-- ============================================================================

create table if not exists public.aneker_suscripciones (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  email       text not null check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  idioma      text not null default 'es' check (idioma in ('es', 'en')),
  origen      text,
  estado      text not null default 'nueva' check (estado in ('nueva', 'activa', 'baja')),
  notas       text
);

-- Un correo, una suscripción: repetirla no duplica ni reenvía la confirmación.
create unique index if not exists aneker_suscripciones_email_idx
  on public.aneker_suscripciones (email);

alter table public.aneker_suscripciones enable row level security;
