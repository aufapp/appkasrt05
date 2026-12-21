# Spesifikasi Keamanan Firestore (LamanCMS)

## 1. Invarian Data Utama

1. **Isolasi Identitas (Zero-Trust)**: Setiap dokumen `users/{userId}` hanya boleh dibaca dan ditulis oleh pemiliknya (`request.auth.uid == userId`) atau admin terverifikasi (`email_verified == true`). Klien tidak pernah dapat mengubah field `role` menjadi admin.
2. **Validasi Email Terverifikasi**: Semua operasi tulis (`create`, `update`, `delete`) mewajibkan `request.auth != null && request.auth.token.email_verified == true`.
3. **Kepemilikan Situs & Halaman**: Setiap dokumen `sites/{siteId}`, `pages/{pageId}`, dan `pages/{pageId}/blocks/{blockId}` memiliki `ownerId` yang tidak dapat diubah (`immutable`) dan wajib sama dengan `request.auth.uid` saat pembuatan.
4. **Master Gate Subkoleksi Blok**: Pembuatan, pengubahan, dan penghapusan blok di `pages/{pageId}/blocks/{blockId}` wajib memverifikasi dokumen induk `pages/{pageId}` menggunakan `get(...)` bahwa `ownerId == request.auth.uid` (atau admin).
5. **Visibilitas Publik Terkendali**: Pengguna tanpa login hanya boleh membaca `sites` dengan `visibility == 'public'`, `pages` dengan `status == 'published'`, serta `blocks` dari halaman yang berstatus `published`. Query `list` pada `pages` wajib membatasi pada `status == 'published'` atau `ownerId == request.auth.uid`.
6. **Ketahanan Terhadap Shadow Field & Value Poisoning**: Semua fungsi `isValid*` menerapkan `hasAll(...)` + `hasOnly(...)`, tipe data ketat, batas `.size()` pada setiap string dan list (`cards.size() <= 6`), serta regex pada `id` dan `slug`.
7. **Integritas Timestamp Server**: `createdAt` saat `create` dan `updatedAt` saat `create`/`update` wajib sama persis dengan `request.time`.

## 2. "Dirty Dozen" Payload Serangan

1. **Identity Spoofing (Site)**: User A membuat `sites/siteA` dengan `ownerId: "userB"`. → Harus `PERMISSION_DENIED`.
2. **Role Escalation (User)**: User A membuat `users/userA` dengan `role: "admin"`. → Harus `PERMISSION_DENIED`.
3. **Shadow Field Injection (Page)**: User A menyisipkan field tak dikenal `isVerified: true` pada `create` halaman. → Harus `PERMISSION_DENIED`.
4. **Unverified Email Write**: Akun dengan `email_verified: false` mencoba menulis `pages/page1`. → Harus `PERMISSION_DENIED`.
5. **Email Spoof Admin**: Akun dengan email admin tetapi `email_verified: false` mencoba menghapus halaman milik user lain. → Harus `PERMISSION_DENIED`.
6. **Orphan Block Create**: User A membuat blok di `pages/missing-page/blocks/b1` yang induknya tidak ada. → Harus `PERMISSION_DENIED`.
7. **Cross-Owner Block Hijack**: User B mencoba menambah blok ke halaman milik User A. → Harus `PERMISSION_DENIED`.
8. **Immutable Owner Mutation**: User A mencoba mengubah `ownerId` atau `siteId` saat update halaman. → Harus `PERMISSION_DENIED`.
9. **ID Poisoning**: User A membuat dokumen halaman dengan ID berisi 200 karakter atau simbol ilegal `../admin`. → Harus `PERMISSION_DENIED`.
10. **List Array Overflow**: User A mengirim `cards` berisi 7 item (melebihi batas 6) atau tipe item bukan map. → Harus `PERMISSION_DENIED`.
11. **Value Poisoning Slug**: User A mengirim `slug: "Halaman Baru!!!"` (huruf besar & karakter terlarang). → Harus `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: User A mengirim `createdAt` berupa waktu palsu di masa lalu/depan (bukan `request.time`). → Harus `PERMISSION_DENIED`.
