# KidPlay

Web app game học tập cho bé 3–10 tuổi. Chạy trên trình duyệt của iPad và điện thoại, cài được như app (PWA).
Công nghệ: Next.js 16 (App Router, TypeScript), MongoDB, three.js.

## Chạy thử trên máy (không cần MongoDB)

Cần Node.js 20 trở lên.

```bash
npm install
npm run build
npm start          # mở http://localhost:3000
```

Không có `MONGODB_URI` thì app chạy **chế độ demo**: dữ liệu lưu trong file `.data/demo-db.json`.

- Khu phụ huynh: `http://localhost:3000/parent`. Đăng nhập bằng Google (cần cài, xem bên dưới) hoặc tài khoản quản trị `bame` / `kidplay123` (lần đầu bắt buộc đổi mật khẩu).
- Màn hình của bé: `http://localhost:3000`. Máy nào phụ huynh đã đăng nhập thì màn đầu hiện ảnh các bé của gia đình đó.

## Gia đình, tài khoản bé và game

- **Mỗi tài khoản Google là một gia đình riêng.** Gia đình chỉ thấy các bé, game tự tạo, kết quả và tranh của mình.
- **Tài khoản bé**: tên, tên đăng nhập (duy nhất trong gia đình), tuổi 3–10, ảnh nhân vật, PIN 4 số. Bé mới có sẵn game và bài học theo tuổi.
- Trang của từng bé: thêm game của **tuổi lớn hơn**, gỡ game, đổi thứ tự, đổi tuổi (có thể đặt lại game theo tuổi mới), giới hạn phút, khung giờ, "học trước chơi sau", ngôn ngữ, khóa tạm.
- **Game có sẵn** dùng chung cho mọi gia đình; chỉ tài khoản quản trị (owner) sửa được và chọn "tuổi mặc định". Phụ huynh nhân bản để có bản riêng rồi sửa.
- **Máy của bé**: phụ huynh đăng nhập trên iPad một lần là máy được gắn với gia đình (có nút bỏ gắn). Bé chạm vào ảnh của mình rồi nhập PIN.

## Bật đăng nhập Google

1. Vào Google Cloud Console → APIs & Services → OAuth consent screen: chọn External, điền tên app, email.
2. Credentials → Create credentials → OAuth client ID → loại **Web application**.
3. Authorized redirect URIs: `https://<tên miền của bạn>/api/auth/google/callback` (thêm `http://localhost:3000/api/auth/google/callback` để chạy thử trên máy).
4. Điền `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` và `APP_URL` vào `.env.local` hoặc biến môi trường trên Vercel.
5. Khi app đang ở chế độ "Testing" trên Google, chỉ các email bạn thêm vào "Test users" đăng nhập được; bấm "Publish app" để ai có Gmail cũng đăng nhập được.

Muốn thử trên iPad trong cùng mạng Wi-Fi: mở `http://<IP máy tính>:3000` trên Safari.

## Chạy với MongoDB

1. Tạo cụm miễn phí trên MongoDB Atlas, lấy chuỗi kết nối.
2. Chép `.env.example` thành `.env.local` và điền:

```
MONGODB_URI=mongodb+srv://...
MONGODB_DB=kidplay
AUTH_SECRET=<chuỗi ngẫu nhiên dài, ví dụ openssl rand -base64 32>
APP_URL=https://<tên miền>
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
ADMIN_USERNAME=bame
ADMIN_INITIAL_PASSWORD=<mật khẩu tạm>
APP_TZ=Asia/Tokyo        # múi giờ tính "hôm nay" và giờ được chơi
```

3. `npm run build && npm start`. Lần chạy đầu tự tạo tài khoản quản trị, 18 game và 27 bài học có sẵn.

Khi có `MONGODB_URI`, app bắt buộc có `AUTH_SECRET`.

## Đưa lên internet (Vercel)

1. Đẩy thư mục này lên GitHub.
2. Trên Vercel: New Project → chọn repo → thêm các biến môi trường ở trên → Deploy.
3. Trên Atlas: Network Access cho phép Vercel kết nối (0.0.0.0/0 hoặc dùng tích hợp Vercel).
4. Trên iPad: mở trang bằng Safari → Chia sẻ → **Thêm vào Màn hình chính**. App sẽ mở toàn màn hình.

## Cách app chạy mượt (tải một lần)

- Khi bé nhập đúng PIN, app tải **một gói** cho bé đó (`/api/kids/<id>/bundle`): game, bài học, cài đặt, tiến độ.
- Màn hình chờ tải trước toàn bộ nhân vật, code các mẫu game và phần 3D. Sau đó cả khu của bé chạy trong một trang, không gọi server khi đang chơi.
- Kết quả và thời gian chơi được gửi theo lô (mỗi phút và khi thoát game), không gửi giữa lúc chơi.
- Service worker (`public/sw.js`) giữ nhân vật, code và font trên máy: lần mở sau gần như tức thì, mất mạng vẫn chơi được.

## Cấu trúc

```
src/
  app/
    page.tsx, ChildPicker.tsx      màn đầu: ảnh các bé của gia đình
    kid/[id]/page.tsx              khu của một bé (KidApp)
    parent/login, parent/password  đăng nhập Google / quản trị, đổi mật khẩu
    parent/(admin)/...             các bé, trang từng bé, thư viện game, tạo/sửa game
    api/auth/google/...            đăng nhập Google (OpenID Connect)
    api/...                        API cho bé (kids/*, kid/*, family/*) và phụ huynh (admin/*)
  kid/
    KidApp.tsx                     tải một lần, đồng hồ chơi, nhắc nghỉ mắt, hết giờ
    PinPad, Home, LearnMap, GameHost, Reward, Reward3D
    games/                         7 mẫu game: count, math, memory, pattern, trace, draw, choose
  lib/
    db.ts                          MongoDB hoặc kho demo, cùng một API
    store.ts                       nghiệp vụ: gia đình, tài khoản bé, PIN, gói tải, kết quả, game
    catalog.ts, seed.ts            game và bài học có sẵn cho 3–10 tuổi (tuổi mặc định)
    auth.ts, guard.ts, google.ts   cookie phụ huynh / máy gia đình / bé (JWT), đăng nhập Google
    client/kid.ts                  nhân vật, tải trước, giọng đọc, âm thanh, chữ Việt/Anh
    kp/                            thư viện 3D và chuyển động của bộ nhân vật
public/kidplay/                    bộ nhân vật 2D (SVG), manifest, font
```

## Kiểm thử tự động

`tests/e2e.mjs` (71 kiểm tra) giả lập Google ngay trong script để test đăng nhập, tạo bé với game mặc định theo tuổi,
thêm game tuổi lớn hơn, chơi hết mọi mẫu game đến màn khen thưởng, tách dữ liệu giữa hai gia đình, khóa PIN,
"học trước chơi sau", giới hạn phút, chơi khi mất mạng và bố cục ở 6 cỡ màn hình iPad/iPhone.
Lệnh chạy đầy đủ (biến môi trường cho Google giả) nằm ở đầu file `tests/e2e.mjs`.

Ảnh chụp từng màn nằm ở `tests/screens/`. Nhớ build lại bản thường (`npm run build`) trước khi đưa lên mạng.

## Bảo mật đã có

- Mật khẩu phụ huynh và mã PIN lưu dạng hash (bcrypt). Không xem lại được PIN, chỉ đặt lại.
- Đăng nhập Google kiểm tra chữ ký, issuer, audience, nonce và state; email phải đã xác minh.
- Mọi API phụ huynh lọc theo gia đình đang đăng nhập; máy chỉ mở được bé của gia đình đã gắn.
- Tài khoản quản trị: sai 5 lần khóa 5 phút; phiên phụ huynh 30 phút, gia hạn khi thao tác.
- PIN của bé: sai 3 lần khóa 1 phút.
- Cookie httpOnly, SameSite=Lax; API phụ huynh chỉ nhận JSON và kiểm tra Origin.

## Thêm một mẫu game mới

1. Viết component trong `src/kid/games/TenMau.tsx` nhận `GameProps` (xem `types.ts`), gọi `setPrompt`, `onProgress`, `onDone`.
2. Thêm vào `src/kid/games/index.tsx` và tên mẫu vào `TEMPLATES` trong `src/lib/store.ts`.
3. Thêm form cấu hình trong `src/app/parent/(admin)/games/GameEditor.tsx`.

## Việc còn lại (Phase 4–5)

- Giọng đọc đang dùng giọng có sẵn của trình duyệt. Giọng tiếng Việt trên iPhone/iPad có thể thiếu: nên tạo sẵn file MP3 khi lưu game.
- Mời bố hoặc mẹ thứ hai vào cùng gia đình (hiện mỗi tài khoản Google là một gia đình).
- Bộ tạo game vẽ từ ảnh tải lên (tự tách nét để tô màu).
"# kidplay" 
