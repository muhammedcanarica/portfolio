# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Portfolyonun iki eşit öncelikli kitlesi var. Yazılım ekipleri Muhammed Can Arıca’nın ağ izleme, masaüstü görüntü işleme ve web projelerini değerlendirir. Oyun geliştirme ekipleri Unity ile geliştirdiği oynanabilir işleri, oyun mekaniklerini ve prosedürel üretim çalışmalarını değerlendirir. Her iki kitle de kendi alanına yakın bir proje bulup teknik içeriğini ve ortaya çıkan ürünü inceleyebilmelidir.

## Product Purpose

Muhammed Can Arıca’nın bir Bilgisayar Mühendisliği öğrencisi olarak geliştirdiği seçilmiş yazılım, araç ve oyunları sunan kişisel portfolyo. Ziyaretçi ilgisini çeken bir çalışmanın mevcut kanıtlarını inceler, ardından CV’yi açabilir veya doğrudan iletişime geçebilir.

## Positioning

Portfolyo, ağ izleme sisteminden Unity araçlarına ve oyunlara uzanan proje çeşitliliğini somut örneklerle gösterir. Her proje için mevcut kanıt türü değişir. Ziyaretçi projeye göre kaynak depoya, canlı demoya, oynanabilir sürüme veya indirilebilir uygulamaya ulaşabilir.

## Operating Context

Site, GitHub Pages için `/portfolio/` taban yoluyla derlenen tek sayfalı bir web portfolyosudur. Türkçe varsayılan dildir. İngilizce arayüz ve içerik dil seçimiyle açılır. Proje bağlantıları GitHub’a, varsa harici demo, oyun veya indirme sayfasına gider. CV her iki dilde PDF olarak sunulur ve iletişim e-posta üzerinden kurulabilir.

## Capabilities and Constraints

- Seçilmiş çalışmaların kategori, durum, teknik açıklama, kullanılan teknolojiler ve mevcut bağlantıları Türkçe ve İngilizce sunulur. İçerik değişiklikleri iki dilde birlikte ele alınır.
- Projeler, hakkında, teknolojiler ve iletişim bölümlerine ana gezinmeden erişilebilir. Chibi portfolyo asistanı, hazır sorular üzerinden projelere, CV’ye ve iletişim seçeneklerine ulaşmak için ek bir yol sunar.
- Mevcut arayüz mobil ve masaüstü ekranları destekler. Ana içeriğe atlama bağlantısı, dile uygun belge etiketi ve azaltılmış hareket tercihi için davranışlar bulunur.

## Brand Commitments

Portfolyo Muhammed Can Arıca adıyla yayınlanır. Mevcut metinlerde kişi kendini birinci tekil şahısla tanıtır. Portre ve chibi asistan karakter görselleri proje içinde saklanır.

## Evidence on Hand

- [`src/data/projects.js`](src/data/projects.js) NetScope, CamerBound, Project Atlantis, DungeonWeaver, Ruilay, AirTune ve Wimmia’nın iki dilde açıklamalarını, teknoloji bilgilerini ve varsa herkese açık proje bağlantılarını içerir.
- [`public/assets/projects/`](public/assets/projects/) sitede kullanılan proje görsellerini ve Project Atlantis’in kapak illüstrasyonunu içerir.
- [`src/data/contactLinks.js`](src/data/contactLinks.js) GitHub profili, e-posta ve yerel Türkçe ve İngilizce CV dosyalarına bağlantıları tanımlar.
- [`src/data/content.js`](src/data/content.js) iki dilde biyografiyi ve sayfa metinlerini içerir. [`public/assets/`](public/assets/) portreyi, CV dosyalarını ve asistan görsellerini barındırır.

## Product Principles

1. Yazılım ve oyun geliştirme ekiplerine eşit öncelik ver.
2. Projelerin çözdüğü problemi ve teknik içeriğini anlat. Her çalışmayı kendi kaynak kodu, demosu, oynanabilir sürümü veya indirme bağlantısı gibi mevcut kanıtlarla destekle.
3. Ziyaretçinin proje incelemesinden CV’ye ve doğrudan iletişime geçebilmesini kolaylaştır.
4. Proje olgularını ve temel ziyaretçi işlemlerini Türkçe ve İngilizce tutarlı sun.
