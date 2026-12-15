# 247 App Store

Công cụ quản trị riêng để tải lên và chia sẻ APK, EXE, ZIP, tiện ích, tài liệu hoặc địa chỉ website. Không xây dựng theo mô hình cửa hàng công khai.

## Cách hoạt động
- Trang gốc là khu vực quản trị. Chỉ người có GitHub token với quyền ghi repo mới có thể thêm, sửa hoặc xóa dữ liệu.
- Mỗi nội dung có một mã chia sẻ riêng: `https://<site>/?a=<shareId>`.
- Người nhận liên kết không cần tài khoản; họ chỉ thấy trang tải hoặc nút mở website của đúng nội dung đó.
- APK/EXE/ZIP và các tệp khác được lưu trong GitHub Releases, không commit vào repository.
- Thống kê lượt tải tệp lấy từ GitHub Releases `download_count`. Đây là tổng lượt tải theo asset, không phải số người dùng duy nhất và có thể cập nhật trễ.
- Liên kết website được mở trực tiếp. Số lượt click website chưa được thống kê ở phiên bản này; cần thêm dịch vụ analytics/backend nếu muốn đếm click chính xác.

## Quản trị lần đầu
1. Tạo GitHub Fine-grained Personal Access Token tại GitHub → Settings → Developer settings → Personal access tokens.
2. Chỉ chọn repository `247-App-Store`; cấp **Contents: Read and write**, **Metadata: Read-only**.
3. Mở trang quản trị → nhập token. Tài khoản được xác thực phải là `Vodanhhp`.
4. Token chỉ tồn tại trong bộ nhớ của trang đang mở; không lưu localStorage và không commit vào repository. Đăng xuất hoặc đóng tab sẽ xóa token khỏi phiên.

Không gửi token qua chat, email hoặc cho người nhận liên kết.

## Triển khai GitHub Pages
Repository → Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Link ngắn
Hiện tại liên kết dùng mã ngắn dạng `?a=xxxxxx` trên địa chỉ GitHub Pages. Muốn rút gọn toàn bộ URL (ví dụ tên miền riêng ngắn), cần gắn tên miền riêng sau khi chốt tên miền.

## Giới hạn thống kê
- Lượt tải APK/EXE/tệp: số liệu GitHub Releases.
- Website: chỉ có link mở website, chưa có số liệu click.
- Chưa có thống kê người tải duy nhất, địa chỉ IP hoặc thiết bị; không thu thập dữ liệu cá nhân người tải.

## Cấu trúc
- `index.html`: đăng nhập quản trị, dashboard và trang chia sẻ riêng.
- `assets/admin.js`: quản trị catalog, upload release, tạo link.
- `assets/app.js`: hiển thị trang chia sẻ.
- `assets/style.css`: giao diện tối giản.
- `data/apps.json`: dữ liệu nội dung.
- `.github/workflows/pages.yml`: triển khai tự động.

## Đăng nhập quản trị không cần nhập token (GitHub App + Cloudflare Worker)

Bản quản trị dùng **GitHub App user authorization** qua Cloudflare Worker. GitHub token và refresh token được giữ ở Cloudflare KV phía máy chủ; trình duyệt chỉ giữ mã phiên ngẫu nhiên. App chỉ được cài vào repository `247-App-Store`, với quyền tối thiểu **Contents: Read and write** và **Metadata: Read-only**. Tài khoản được phép duy nhất: `Vodanhhp`.

### Cấu hình một lần

1. Mở GitHub → Settings → Developer settings → **GitHub Apps** → New GitHub App.
2. Điền:
   - GitHub App name: `247 App Store Manager`
   - Homepage URL: `https://vodanhhp.github.io/247-App-Store/`
   - Callback URL: `https://<worker-name>.<account>.workers.dev/auth/callback`
   - Enable **Request user authorization (OAuth) during installation**.\n   - Keep expiring user authorization tokens enabled so the Worker can refresh the session automatically.
   - Webhook: không bật nếu không dùng.
3. Repository permissions:
   - **Contents: Read and write**
   - **Metadata: Read-only**
   - Không cấp quyền khác.
4. Tạo App, ghi lại **Client ID** và tạo **Client secret**.
5. Trong mục Install App, cài App **chỉ cho repository `247-App-Store`**.
6. Trong Cloudflare tạo KV namespace tên `247-APP-STORE-SESSIONS`.
7. Cài Wrangler và đăng nhập Cloudflare, sau đó điền ID KV vào `wrangler.toml` (đổi tên từ `wrangler.toml.example`).
8. Đặt `GITHUB_CLIENT_ID` trong vars và Client secret:
   ```sh
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler deploy
   ```
9. Sau khi Worker được triển khai, sửa `assets/config.js`: thay URL mẫu bằng URL Worker thực tế rồi commit và đẩy lên GitHub.
10. Mở GitHub Pages → bấm **Đăng nhập bằng GitHub**. Chỉ tài khoản `Vodanhhp` được vào quản trị.

GitHub App user token có thời hạn; Worker tự làm mới bằng refresh token ở phía máy chủ. Bạn không cần sao chép hoặc nhập token. Phiên quản trị tự hết hạn và có thể đăng xuất bất cứ lúc nào.

### Giới hạn tải lên hiện tại

Worker hiện giới hạn mỗi lần tải lên 95 MB để nằm dưới giới hạn request body của Cloudflare Workers Free. Để hỗ trợ file lớn (hàng trăm MB đến GB), bước tiếp theo là chuyển phần lưu tệp sang Cloudflare R2 multipart upload. Catalog và các chức năng quản trị vẫn dùng GitHub.

Không commit Client Secret, GitHub access token, refresh token hoặc session key vào repository.
