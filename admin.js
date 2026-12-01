// Mesaj portalı: sadece yönetici (sen) giriş yapıp mesajları görebilir.
// Kimin neyi görebileceğini tarayıcı değil, Supabase'deki kurallar
// (supabase/kurulum.sql) belirler. Bu sayfa sadece ekrandır.

const ayarlar = window.supabaseAyarlari || {};

const girisEkrani = document.getElementById('giris-ekrani');
const mesajEkrani = document.getElementById('mesaj-ekrani');
const girisFormu = document.getElementById('giris-formu');
const girisDurum = document.getElementById('giris-durum');
const cikisDugmesi = document.getElementById('cikis');
const yenileDugmesi = document.getElementById('yenile');
const liste = document.getElementById('mesaj-listesi');
const listeDurum = document.getElementById('liste-durum');
const okunmamisSayisi = document.getElementById('okunmamis-sayisi');
const filtreDugmeleri = document.querySelectorAll('.filtre');

let filtre = 'hepsi';
let istemci = null;

if (!ayarlar.url || !ayarlar.anonKey || !window.supabase) {
  document.getElementById('ayar-uyari').hidden = false;
} else {
  istemci = window.supabase.createClient(ayarlar.url, ayarlar.anonKey);
  baslat();
}

async function baslat() {
  const { data } = await istemci.auth.getSession();
  ekraniGoster(data.session);

  istemci.auth.onAuthStateChange((_olay, oturum) => ekraniGoster(oturum));
}

function ekraniGoster(oturum) {
  const girisli = Boolean(oturum);
  girisEkrani.hidden = girisli;
  mesajEkrani.hidden = !girisli;
  cikisDugmesi.hidden = !girisli;
  if (girisli) mesajlariYukle();
}

// ---- Giriş / çıkış ----

girisFormu.addEventListener('submit', async (olay) => {
  olay.preventDefault();
  const dugme = girisFormu.querySelector('button');
  dugme.disabled = true;
  girisDurum.textContent = 'Giriş yapılıyor...';

  const { error } = await istemci.auth.signInWithPassword({
    email: document.getElementById('giris-eposta').value.trim(),
    password: document.getElementById('giris-sifre').value
  });

  dugme.disabled = false;
  girisDurum.textContent = error ? 'E-posta veya şifre hatalı.' : '';
  if (!error) document.getElementById('giris-sifre').value = '';
});

cikisDugmesi.addEventListener('click', async () => {
  await istemci.auth.signOut();
  liste.replaceChildren();
});

// ---- Mesajlar ----

yenileDugmesi.addEventListener('click', mesajlariYukle);

filtreDugmeleri.forEach((dugme) => {
  dugme.addEventListener('click', () => {
    filtre = dugme.dataset.filtre;
    filtreDugmeleri.forEach((d) => d.classList.toggle('secili', d === dugme));
    mesajlariYukle();
  });
});

async function mesajlariYukle() {
  listeDurum.textContent = 'Yükleniyor...';

  let sorgu = istemci
    .from('mesajlar')
    .select('*')
    .order('olusturma', { ascending: false });
  if (filtre === 'okunmamis') sorgu = sorgu.eq('okundu', false);

  const { data, error } = await sorgu;
  if (error) {
    listeDurum.textContent = 'Mesajlar alınamadı: ' + error.message;
    return;
  }

  liste.replaceChildren(...data.map(mesajKarti));
  listeDurum.textContent = data.length === 0 ? 'Gösterilecek mesaj yok.' : '';
  okunmamisSayisiniGuncelle();
}

async function okunmamisSayisiniGuncelle() {
  const { count } = await istemci
    .from('mesajlar')
    .select('id', { count: 'exact', head: true })
    .eq('okundu', false);
  okunmamisSayisi.textContent = count ? count + ' yeni' : '';
  document.title = (count ? '(' + count + ') ' : '') + 'Mesaj Portalı — Mehmet Toprak';
}

// Bir mesaj için ekrandaki kartı oluşturur.
// Ziyaretçinin yazdığı her şey textContent ile eklenir (innerHTML değil),
// böylece mesajın içine kod yazılsa bile çalışmaz.
function mesajKarti(m) {
  const li = document.createElement('li');
  li.className = 'mesaj' + (m.okundu ? '' : ' yeni');

  const ust = document.createElement('div');
  ust.className = 'mesaj-ust';

  const ad = document.createElement('strong');
  ad.textContent = m.ad || 'İsimsiz';
  ust.appendChild(ad);

  if (m.eposta) {
    const eposta = document.createElement('a');
    eposta.href = 'mailto:' + encodeURIComponent(m.eposta) + '?subject=' + encodeURIComponent('Re: Portfolyo mesajın');
    eposta.textContent = m.eposta;
    ust.appendChild(eposta);
  }

  const tarih = document.createElement('time');
  tarih.dateTime = m.olusturma;
  tarih.textContent = new Date(m.olusturma).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
  ust.appendChild(tarih);

  const metin = document.createElement('p');
  metin.className = 'mesaj-metin';
  metin.textContent = m.mesaj;

  const dugmeler = document.createElement('div');
  dugmeler.className = 'mesaj-dugmeler';

  const okunduDugmesi = document.createElement('button');
  okunduDugmesi.type = 'button';
  okunduDugmesi.textContent = m.okundu ? 'Okunmadı yap' : 'Okundu yap';
  okunduDugmesi.addEventListener('click', async () => {
    okunduDugmesi.disabled = true;
    const { error } = await istemci.from('mesajlar').update({ okundu: !m.okundu }).eq('id', m.id);
    if (error) listeDurum.textContent = 'Güncellenemedi: ' + error.message;
    mesajlariYukle();
  });

  const silDugmesi = document.createElement('button');
  silDugmesi.type = 'button';
  silDugmesi.className = 'sil';
  silDugmesi.textContent = 'Sil';
  silDugmesi.addEventListener('click', async () => {
    if (!confirm('Bu mesaj kalıcı olarak silinsin mi?')) return;
    silDugmesi.disabled = true;
    const { error } = await istemci.from('mesajlar').delete().eq('id', m.id);
    if (error) listeDurum.textContent = 'Silinemedi: ' + error.message;
    mesajlariYukle();
  });

  dugmeler.append(okunduDugmesi, silDugmesi);
  li.append(ust, metin, dugmeler);
  return li;
}
