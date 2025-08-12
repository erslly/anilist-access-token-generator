# AniList Access Token Generator

AniList API için access token otomatik üreten TypeScript projesi.

## Kurulum

```bash
# Bağımlılıkları kur
pnpm install

# Projeyi çalıştır
pnpm start

# Geliştirme modunda çalıştır (otomatik yeniden başlatma)
pnpm dev

# TypeScript build
pnpm build
```

## Kullanım

1. Projeyi çalıştır: `pnpm start`
2. Client ID'yi gir
3. Client Secret'ı gir
4. Access token otomatik olarak oluşturulacak

## Gereksinimler

- Node.js 18+
- pnpm

## Proje Yapısı

```
src/
├── index.ts                 # Ana giriş noktası
└── AniListTokenGenerator.ts # Token generator sınıfı
```
