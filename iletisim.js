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

// Düğmeyi boyar: açıkken siyah zemin + beyaz yazı, kapalıyken eski hali
function markButton(button, isOn) {
  if (isOn) {
    button.style.background = 'black';
    button.style.color = 'white';
  } else {
    button.style.background = '';
    button.style.color = '';
  }
}

function changeImageSource(button) {
  let myImage = document.getElementById('myImage');

  if (myImage.src.includes('kafe-cover')) {
    myImage.src = 'assets/baumit-cover.webp';   // geri eski görsel
    markButton(button, false);
  } else {
    myImage.src = 'assets/kafe-cover.webp';     // yeni görsel
    markButton(button, true);
  }
}

function addItalic(button) {
  let baslik = document.getElementById('baslik');

  if (baslik.style.fontStyle === 'italic') {
    baslik.style.fontStyle = 'normal';   // italikse düz yap
    markButton(button, false);
  } else {
    baslik.style.fontStyle = 'italic';   // değilse italik yap
    markButton(button, true);
  }
}

function showParent(button) {
  let childElement = document.getElementById('child');
  let parentElement = childElement.parentElement;

  if (childElement.style.background === 'yellow') {
    childElement.style.background = '';   // boş = eski haline dön
    parentElement.style.outline = '';
    markButton(button, false);
  } else {
    childElement.style.background = 'yellow';     // çocuk: sarı
    parentElement.style.outline = '3px solid red'; // ebeveyn: kırmızı çerçeve
    markButton(button, true);
  }
}

function addChild(button) {
  let parentElement = document.getElementById('parent');
  let yeniCocuk = document.getElementById('yeni-cocuk');

  if (yeniCocuk) {
    yeniCocuk.remove();            // zaten varsa sil
    markButton(button, false);
  } else {
    // 1. Kutu: mesaj alanının hepsini içine koyacağımız div
    let newChild = document.createElement('div');
    newChild.id = 'yeni-cocuk';
    newChild.className = 'contact-row';

    // 2. Başlık
    let etiket = document.createElement('span');
    etiket.textContent = '05 / Mesaj';

    // 3. Ad ve e-posta alanları (isteğe bağlı, cevap verebilmen için)
    let adAlani = document.createElement('input');
    adAlani.type = 'text';
    adAlani.placeholder = 'Adın (isteğe bağlı)';
    adAlani.maxLength = 100;
    adAlani.className = 'mesaj-girdi';

    let epostaAlani = document.createElement('input');
    epostaAlani.type = 'email';
    epostaAlani.placeholder = 'E-postan (cevap için, isteğe bağlı)';
    epostaAlani.maxLength = 200;
    epostaAlani.className = 'mesaj-girdi';

    // 4. Yazı yazılabilen alan
    let mesajAlani = document.createElement('textarea');
    mesajAlani.placeholder = 'Mesajını buraya yaz...';
    mesajAlani.rows = 4;
    mesajAlani.maxLength = 5000;
    mesajAlani.className = 'mesaj-girdi';

    // Spam tuzağı: insanlar görmez, botlar doldurur. Doluysa mesajı göndermeyiz.
    let tuzak = document.createElement('input');
    tuzak.type = 'text';
    tuzak.tabIndex = -1;
    tuzak.autocomplete = 'off';
    tuzak.setAttribute('aria-hidden', 'true');
    tuzak.style.display = 'none';

    // 5. Gönder düğmesi
    let gonder = document.createElement('button');
    gonder.type = 'button';
    gonder.textContent = 'Gönder';

    // 6. Sonucun (gönderildi / hata) yazılacağı yer
    let sonuc = document.createElement('p');
    sonuc.setAttribute('role', 'status');

    gonder.onclick = async function () {
      let mesaj = mesajAlani.value.trim();
      let eposta = epostaAlani.value.trim();

      if (mesaj === '') {
        sonuc.textContent = 'Önce bir şey yaz.';
        return;
      }
      if (eposta !== '' && !epostaAlani.checkValidity()) {
        sonuc.textContent = 'E-posta adresi geçerli görünmüyor.';
        return;
      }
      if (tuzak.value !== '') return;   // bot

      gonder.disabled = true;
      sonuc.textContent = 'Gönderiliyor...';

      try {
        await mesajiKaydet(adAlani.value.trim(), eposta, mesaj);
        sonuc.textContent = 'Teşekkürler, mesajın ulaştı.';
        adAlani.value = '';
        epostaAlani.value = '';
        mesajAlani.value = '';
      } catch (hata) {
        sonuc.textContent = 'Mesaj gönderilemedi, lütfen daha sonra tekrar dene.';
        console.error(hata);
      } finally {
        gonder.disabled = false;
      }
    };

    // 7. Alanları, düğmeyi ve sonucu bir araya topla (satırın sağ sütunu)
    let alan = document.createElement('div');
    alan.className = 'mesaj-formu';
    alan.appendChild(adAlani);
    alan.appendChild(epostaAlani);
    alan.appendChild(mesajAlani);
    alan.appendChild(tuzak);
    alan.appendChild(gonder);
    alan.appendChild(sonuc);

    // 8. Başlığı ve alanı kutuya, kutuyu da ebeveynin içine ekle
    newChild.appendChild(etiket);
    newChild.appendChild(alan);
    parentElement.appendChild(newChild);

    mesajAlani.focus();   // imleç direkt yazı alanına gelsin
    markButton(button, true);
  }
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