# AgentScope (Türkçe)

<p align="center">
  <img src="https://raw.githubusercontent.com/AliBasboga/agentscope/main/assets/report-example.png" alt="AgentScope Skor Kartı" width="600"/>
</p>

<p align="center">
  <b>Kodlama ajanlarınızın (coding-agent) "hijyen" skorunu tek komutla denetleyin.</b>
</p>

<p align="center">
  <b>English</b> | <a href="README.md">Türkçe</a>
</p>

---

## 🚀 Sorun Nedir?
Her gün Claude Code, Cursor, Windsurf gibi ajanlara tüm repolarınızı açıyorsunuz. Peki, bu ajanlar repoda neleri görüyor ve neler yapabiliyor? AgentScope, ajanlarınız için "güvenlik ve hijyen" denetimi yapar:

*   **Secrets:** API anahtarları, tokenlar ve yanlışlıkla commit edilmiş `.env` dosyaları.
*   **Prompt-Injection:** Ajanları manipüle etmek için yerleştirilmiş "ignore all instructions" komutları.
*   **Hook & MCP Riskleri:** Veri sızdıran scriptler veya güvenli olmayan HTTP MCP sunucuları.
*   **Token İsrafı:** Gereksiz büyük dosyalarla artan LLM maliyetleri.

## ⚡ Hızlı Başlangıç
Kurulum yapmanıza gerek yok, doğrudan çalıştırın:

```bash
npx agentscope scan .
```

## 📊 Nasıl Çalışır?
AgentScope, deponuzu analiz ederek **0 ile 100** arasında ağırlıklı bir puan üretir.

| Kategori | Ağırlık | Açıklama |
| :--- | :--- | :--- |
| **Tamlık** | 30% | `CLAUDE.md`, `.gitignore` vb. kontroller. |
| **Secrets** | 20% | Kimlik bilgisi ve token taraması. |
| **Injection** | 20% | Prompt-injection saldırı vektörleri. |
| **Hooks & MCP** | 15% | Çalıştırma ve iletişim güvenliği. |
| **Token İsrafı** | 15% | Gereksiz bağlam (context) boyutu. |

> **CI Entegrasyonu:** Eğer skor **50'nin altındaysa** hata kodu (exit code 2) döner, böylece CI süreçlerinizi güvence altına alabilirsiniz.

## 🛠 Kullanım
```bash
agentscope scan [yol] [seçenekler]
```

*   `--json`: Makine tarafından okunabilir çıktı.
*   `--fix`: Önceliklendirilmiş düzeltme raporu ekler.
*   `--quiet`: Sadece özet satırını basar.

## 📄 Lisans
MIT
