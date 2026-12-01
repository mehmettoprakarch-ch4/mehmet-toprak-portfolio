# Mesaj portalı kurulumu

İletişim sayfasındaki **Mesaj gönder** formu mesajları Supabase'e kaydeder.
Mesajları `admin.html` sayfasından (sadece sen) okursun, her yeni mesajda
Gmail'ine bildirim e-postası gelir.

```
Ziyaretçi ──> iletisim.html ──> Supabase (mesajlar tablosu) ──> admin.html (sadece sen)
                                        │
                                        └──> Resend ──> Gmail bildirimi
```

Hesap açma, şifre ve anahtar kopyalama adımlarını **sen** yapmalısın.

## 1. Supabase projesi aç
1. https://supabase.com adresinde ücretsiz hesap aç.
2. **New project** → bir isim ver (ör. `portfolyo`), bölge olarak **Central EU (Frankfurt)** seç.
   Veritabanı şifresini bir yere kaydet.

## 2. Tabloyu ve güvenlik kurallarını kur
1. Sol menü → **SQL Editor** → **New query**.
2. `supabase/kurulum.sql` dosyasının tamamını yapıştır → **Run**.
   "Success" görmelisin.

## 3. Yönetici hesabını oluştur (sadece sen)
1. Sol menü → **Authentication** → **Users** → **Add user** → **Create new user**.
2. E-posta: `mehmettoprakarch@gmail.com` (kurulum.sql içindeki adresle **aynı** olmalı),
   güçlü bir şifre belirle, **Auto Confirm User** işaretli olsun.
3. **Authentication** → **Sign In / Providers** → **Allow new users to sign up** kapat.
   Böylece başka kimse hesap açamaz.

## 4. Siteyi Supabase'e bağla
1. Panelde üstteki **Connect** düğmesi (veya **Project Settings → API**).
2. **Project URL** ve **anon / publishable** anahtarını kopyala.
3. `supabase-ayarlar.js` dosyasında tırnakların arasına yapıştır.

> `anon / publishable` anahtarın sitede görünmesi normaldir. **`service_role` / `secret`**
> anahtarını ise asla siteye koyma.

## 5. E-posta bildirimi (Resend)
1. https://resend.com adresinde **`mehmettoprakarch@gmail.com`** ile ücretsiz hesap aç.
   (Kendi alan adın olmadan Resend sadece hesap sahibinin adresine e-posta gönderebilir,
   bize de zaten bu lazım.)
2. **API Keys** → **Create API Key** → izin: *Sending access* → anahtarı kopyala (`re_...`).
3. Supabase → **SQL Editor** → yeni sorguya şunu yaz, `re_...` yerine kendi anahtarını koy, **Run**:
   ```sql
   select vault.create_secret('re_...', 'resend_api_key');
   ```
   Anahtar böylece Supabase'in şifreli kasasında (Vault) durur, sitenin kodunda değil.

Bu adımı atlarsan mesajlar yine kaydedilir, sadece e-posta gelmez.

## 6. Dene
1. `iletisim.html` → **Mesaj gönder** → bir deneme mesajı yaz → **Gönder**.
   "Teşekkürler, mesajın ulaştı." görmelisin.
2. Birkaç saniye içinde Gmail'ine "Yeni mesaj: ..." e-postası gelmeli (Spam klasörüne de bak).
3. `admin.html` → e-posta ve şifrenle giriş yap → mesaj listede olmalı.

## Portal adresi
Yayındaki sitede: `https://<github-kullanıcı-adın>.github.io/mehmet-toprak-portfolio/admin.html`.
Sitede bu sayfaya link yok ve arama motorlarına kapalı. Ama asıl güvenlik şifrede ve
Supabase kurallarında: sayfayı bulan biri de giriş yapmadan hiçbir mesajı göremez.

## Sorun olursa
- **"Mesaj gönderilemedi"**: tarayıcıda F12 → Console'daki hataya bak. Genelde
  `supabase-ayarlar.js` boş ya da yanlış kopyalanmıştır.
- **Giriş olmuyor**: 3. adımdaki kullanıcının e-postası kurulum.sql'deki ile aynı mı?
- **Giriş oluyor ama mesaj görünmüyor**: aynı sebep; e-postalar birebir aynı olmalı.
- **E-posta gelmiyor**: Supabase → **Database → Extensions** içinde `pg_net` açık mı,
  5. adımdaki `select vault.create_secret(...)` çalıştı mı?
