-- ============================================================
-- Mesaj portalı kurulumu
-- Supabase panelinde: SQL Editor > New query > bu dosyanın tamamını
-- yapıştır > Run. Bir kez çalıştırmak yeterli.
-- ============================================================

-- 1) Mesajların saklanacağı tablo
create table if not exists public.mesajlar (
  id         bigint generated always as identity primary key,
  olusturma  timestamptz not null default now(),
  ad         text check (char_length(ad) <= 100),
  eposta     text check (char_length(eposta) <= 200),
  mesaj      text not null check (char_length(mesaj) between 1 and 5000),
  okundu     boolean not null default false
);

-- Sitenin bu tabloya web üzerinden (Data API) ulaşabilmesi için izinler.
-- Kim hangi satırı görebilir, aşağıdaki RLS kuralları ayrıca sınırlar.
grant insert on public.mesajlar to anon;
grant select, insert, update, delete on public.mesajlar to authenticated;

-- 2) Güvenlik: tabloya varsayılan olarak kimse erişemesin,
--    sonra aşağıdaki kurallarla tek tek izin verelim.
alter table public.mesajlar enable row level security;

-- Yönetici kim? Sadece bu e-postayla giriş yapan kişi.
create or replace function public.yonetici_mi()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'mehmettoprakarch@gmail.com'
$$;

-- Ziyaretçiler: sadece yeni mesaj bırakabilir, hiçbir mesajı okuyamaz.
drop policy if exists "ziyaretci mesaj birakabilir" on public.mesajlar;
create policy "ziyaretci mesaj birakabilir"
  on public.mesajlar for insert
  to anon, authenticated
  with check (okundu = false);

-- Yönetici: okuyabilir, okundu işaretleyebilir, silebilir.
drop policy if exists "yonetici okur" on public.mesajlar;
create policy "yonetici okur"
  on public.mesajlar for select
  to authenticated
  using (public.yonetici_mi());

drop policy if exists "yonetici gunceller" on public.mesajlar;
create policy "yonetici gunceller"
  on public.mesajlar for update
  to authenticated
  using (public.yonetici_mi())
  with check (public.yonetici_mi());

drop policy if exists "yonetici siler" on public.mesajlar;
create policy "yonetici siler"
  on public.mesajlar for delete
  to authenticated
  using (public.yonetici_mi());

-- 3) E-posta bildirimi: her yeni mesajda Resend üzerinden sana e-posta gider.
--    Resend anahtarı bu dosyada DEĞİL, Supabase Vault'ta saklanır
--    (KURULUM.md, adım 5). Anahtar yoksa mesaj yine kaydedilir, sadece
--    e-posta gitmez.
create extension if not exists pg_net with schema extensions;

create or replace function public.yeni_mesaj_bildir()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  anahtar text;
begin
  select decrypted_secret into anahtar
  from vault.decrypted_secrets
  where name = 'resend_api_key'
  limit 1;

  if anahtar is null then
    return new;
  end if;

  perform net.http_post(
    url     := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || anahtar,
      'Content-Type',  'application/json'
    ),
    body    := jsonb_strip_nulls(jsonb_build_object(
      'from',     'Portfolyo <onboarding@resend.dev>',
      'to',       jsonb_build_array('mehmettoprakarch@gmail.com'),
      'subject',  'Yeni mesaj: ' || coalesce(nullif(trim(new.ad), ''), 'İsimsiz'),
      'reply_to', nullif(trim(new.eposta), ''),
      'text',     'Kimden: ' || coalesce(nullif(trim(new.ad), ''), 'İsimsiz')
                  || E'\nE-posta: ' || coalesce(nullif(trim(new.eposta), ''), '-')
                  || E'\n\n' || new.mesaj
                  || E'\n\nTüm mesajlar için portala gir.'
    ))
  );

  return new;
end
$$;

revoke all on function public.yeni_mesaj_bildir() from public, anon, authenticated;

drop trigger if exists yeni_mesaj_bildirimi on public.mesajlar;
create trigger yeni_mesaj_bildirimi
  after insert on public.mesajlar
  for each row execute function public.yeni_mesaj_bildir();
