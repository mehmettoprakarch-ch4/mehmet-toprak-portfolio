const contactDetails = window.iletisimBilgileri || {};
document.querySelectorAll('[data-contact]').forEach(row => {
  const key = row.dataset.contact;
  const value = String(contactDetails[key] || '').trim();
  if (!value) return;
  const link = document.createElement('a');
  link.className = 'contact-value';
  if (key === 'telefon') {
    const number = value.replace(/[\s().-]/g, '');
    if (!/^\+?\d{7,15}$/.test(number)) return;
    link.href = 'tel:' + number;
    link.textContent = value + ' ↗';
  } else if (key === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return;
    link.href = 'mailto:' + value;
    link.textContent = value + ' ↗';
  } else {
    let url;
    try { url = new URL(value); } catch { return; }
    if (!['https:', 'http:'].includes(url.protocol)) return;
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/$/, '') + ' ↗';
  }
  row.querySelector('.contact-value').replaceWith(link);
});

// ---- Mesaj formu ----
// "Mesaj gönder" düğmesi formu açıp kapatır; form gönderilince mesaj Supabase'e kaydedilir.
const mesajAc = document.querySelector('.mesaj-ac');
const mesajFormu = document.getElementById('mesaj-formu');
const mesajDurum = mesajFormu.querySelector('.mesaj-durum');
const mesajGonder = mesajFormu.querySelector('.mesaj-gonder');

mesajAc.addEventListener('click', () => {
  const acik = mesajAc.getAttribute('aria-expanded') === 'true';
  mesajAc.setAttribute('aria-expanded', String(!acik));
  mesajFormu.hidden = acik;
  if (!acik) mesajFormu.elements.mesaj.focus();
});

mesajFormu.addEventListener('submit', async (olay) => {
  olay.preventDefault();
  const alanlar = mesajFormu.elements;
  const mesaj = alanlar.mesaj.value.trim();
  const eposta = alanlar.eposta.value.trim();

  if (mesaj === '') {
    durumYaz('Önce bir şey yaz.', 'hata');
    alanlar.mesaj.focus();
    return;
  }
  if (eposta !== '' && !alanlar.eposta.checkValidity()) {
    durumYaz('E-posta adresi geçerli görünmüyor.', 'hata');
    alanlar.eposta.focus();
    return;
  }
  if (alanlar.web.value !== '') return;   // spam tuzağı: insanlar bu alanı görmez

  mesajGonder.disabled = true;
  durumYaz('Gönderiliyor...');

  try {
    await mesajiKaydet(alanlar.ad.value.trim(), eposta, mesaj);
    mesajFormu.reset();
    durumYaz('Teşekkürler, mesajın ulaştı.', 'tamam');
  } catch (hata) {
    console.error(hata);
    durumYaz('Mesaj gönderilemedi, lütfen daha sonra tekrar dene.', 'hata');
  } finally {
    mesajGonder.disabled = false;
  }
});

function durumYaz(metin, tur = '') {
  mesajDurum.textContent = metin;
  mesajDurum.dataset.tur = tur;
}

// Mesajı Supabase'deki "mesajlar" tablosuna yazar.
// Kütüphane gerekmez: Supabase her tablo için hazır bir web adresi (REST) sunar.
async function mesajiKaydet(ad, eposta, mesaj) {
  let ayarlar = window.supabaseAyarlari || {};
  if (!ayarlar.url || !ayarlar.anonKey) {
    throw new Error('supabase-ayarlar.js doldurulmamış.');
  }

  let cevap = await fetch(ayarlar.url + '/rest/v1/mesajlar', {
    method: 'POST',
    headers: {
      'apikey': ayarlar.anonKey,
      'Authorization': 'Bearer ' + ayarlar.anonKey,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify({ ad: ad || null, eposta: eposta || null, mesaj: mesaj })
  });

  if (!cevap.ok) {
    throw new Error('Supabase hatası: ' + cevap.status + ' ' + await cevap.text());
  }
}