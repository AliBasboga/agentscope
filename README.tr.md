# AgentScope (Türkçe)

<p align="center">
  <a href="README.md"><b>🇺🇸 English version</b></a>
</p>

<p align="center">
  <img src="https://github.com/AliBasboga/agentscope/blob/main/assets/report-example.png?raw=true" alt="AgentScope Raporu" width="700"/>
</p>

<p align="center">
  <b>Kodlama ajanlarınızın (coding-agent) "güvenlik ve hijyen" skorunu tek komutla denetleyin.</b>
</p>

---

## 🚀 Projenin Amacı
Günümüzde kodlama ajanlarına (Claude Code, Cursor, Windsurf vb.) repolarımızda derin bir erişim izni veriyoruz. Bu ajanlar; API anahtarlarımızı, CI scriptlerimizi, MCP sunucularımızı ve dokümantasyonumuzu görebiliyor.

**AgentScope**, deponuzun bir "ajan hijyen denetimini" gerçekleştirir. Ajanlar tarafından okunabilen dosyalarınızın güvenli olup olmadığını, potansiyel güvenlik açıklarını ve LLM token bütçenizi gereksiz tüketen konfigürasyonları tespit eder.

## ⚡ Hızlı Başlangıç
Kurulum yapmanıza gerek yok, doğrudan çalıştırın:

```bash
npx agentscope scan .
```

## 📊 Neleri Denetliyoruz?
Deponuzu 5 ana kategoride **0-100 arası** bir skora göre puanlıyoruz:

| Kategori | Ağırlık | Açıklama |
| :--- | :---: | :--- |
| **Tamlık (Completeness)** | 30% | `CLAUDE.md`, `.gitignore` gibi ajan konfigürasyonları. |
| **Gizli Bilgiler (Secrets)** | 20% | API anahtarları, tokenlar ve `.env` sızıntıları. |
| **Prompt-Injection** | 20% | Ajanları manipüle eden zararlı komutlar. |
| **Hooks & MCP** | 15% | Riskli `curl|bash` scriptleri ve HTTP sunucuları. |
| **Token İsrafı** | 15% | Gereksiz büyük dosyalar (LLM maliyet artışı). |

> **CI Entegrasyonu:** Skor **50'nin altındaysa** program hata kodu (`exit 2`) döner. Bu sayede, güvenlik standartlarınıza uymayan repoların deployment'ını otomatik engelleyebilirsiniz.

## 🛠 Kullanım Parametreleri
```bash
agentscope scan [yol] [seçenekler]
```

*   `--json`: CI süreçlerinde takip için makine tarafından okunabilir JSON çıktısı.
*   `--fix`: Hataları düzeltmek için önceliklendirilmiş aksiyon planı sağlar.
*   `--quiet`: Sadece skor özetini döndürür (dashboards için uygundur).

## 🧩 Neden AgentScope Kullanmalıyım?
Kodlama ajanları, deponuzda "root yetkisine" sahip otonom stajyerler gibidir.
- **Sıfır Bağımlılık (Zero-Dependency):** Güvenlik denetimi yaparken yeni bir tedarik zinciri riski eklemez.
- **Yerel Çalışır:** Verileriniz asla makinenizden dışarı çıkmaz.
- **Aksiyon Odaklı:** Sadece sorunları bulmaz, nasıl düzelteceğinizi adım adım gösterir.

---

## 🗺️ Yol Haritası
- [ ] **Canlı Maliyet Takibi:** Hangi dosyanın ajana ne kadar token maliyeti olduğunu izleme.
- [ ] **Branch Karşılaştırma:** Farklı branch'lerin hijyen skorlarını takip etme.
- [ ] **Plugin Registry:** Topluluk destekli özel güvenlik kuralları ekleme.

## 📄 Lisans
MIT — Ajanınızın yapmasını isteyeceğiniz her şeyi yapmakta özgürsünüz.
