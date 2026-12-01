# Universal Hub — ilk çalışan sürüm

Bu paket, Supabase'e bağlanan ilk web uygulaması iskeletidir. Gerçek e-posta/şifre kaydı, giriş, Hub oluşturma ve Hub içi forum konu listesi/oluşturma içerir.

## 1) Supabase ayarı
1. Supabase > SQL Editor > New query aç.
2. `sql/setup.sql` dosyasının tamamını yapıştırıp Run'a bas.
3. Başarılı mesajını görmeden sonraki adıma geçme.

## 2) Publishable key
`config.js` dosyasını aç:
- `supabaseUrl` zaten senin proje URL'inle dolduruldu.
- `supabaseAnonKey` değerini Supabase Dashboard > Project Settings > API Keys bölümündeki **Publishable key** ile değiştir.

**Secret key / service_role key kullanma ve GitHub'a koyma.** Publishable key tarayıcıda kullanılmak içindir; güvenliği RLS politikaları sağlar.

## 3) GitHub Pages'e yükleme
1. ZIP'i iPad'de Dosyalar uygulamasına indir ve aç.
2. İçindeki `index.html`, `style.css`, `app.js`, `config.js` ve `sql` klasörünü repo köküne yükle.
3. Var olan aynı isimli dosyaları değiştir.
4. Commit changes yap.
5. GitHub Pages'in yeniden yayınlanmasını bekle.

## 4) Bilinen kapsam
Bu sürümde hesap açma/giriş, Hub oluşturma, Hub listeleme ve temel forum konuları vardır. E-posta doğrulaması açıkken kullanıcı kayıt sonrası e-postasındaki bağlantıya basmalıdır.

Henüz yapılmayanlar: davet sistemi, gelişmiş rol/izin yönetim ekranı, mesajlaşma, dosya yükleme, takvim, okul sınıf/öğretmen/öğrenci modülleri, özel Hub alt alan adları ve yönetici paneli. Bunlar sonraki sürümlerde eklenmelidir.

## Güvenlik notu
İlk denemeyi kişisel test hesabıyla yap. Kullanıcı davetleri, gelişmiş yönetici işlemleri ve tüm veri tabloları için ek RLS testleri yapılmadan gerçek okul/işletme verisi yükleme.
