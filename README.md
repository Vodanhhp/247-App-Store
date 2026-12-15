# 247 App Store

Công cụ quản trị riêng để tải lên và chia sẻ APK, EXE, ZIP, tiện ích, tài liệu hoặc địa chỉ website. Không xây dựng theo mô hình cửa hàng công khai.

## Cách hoạt động
- Trang gốc là khu vực quản trị riêng.
- Mỗi nội dung có một mã chia sẻ riêng: `https://<site>/?a=<shareId>`.
- Người nhận liên kết không cần tài khoản; họ chỉ thấy trang tải hoặc nút mở website của đúng nội dung đó.
- APK/EXE và các tệp khác được lưu trong GitHub Releases, không commit vào repository.
- Thống kê lượt tải tệp lấy từ GitHub Releases `download_count`. Đây là tổng lượt tải asset, không phải số người dùng duy nhất và có thể cập nhật trễ.
- Liên kết website được mở trực tiếp. Số lượt click website chưa được thống kê ở phiên bản này.

## Đăng nhập quản trị không cần nhập token (GitHub App + Cloudflare Worker)

Bản quản trị dùng GitHub App user authorization qua Cloudflare Worker. GitHub access token và refresh token được giữ ở Cloudflare KV phía máy chủ; trình duyệt chỉ giữ mã phiên ngẫu nhiên. App chỉ được cài vào repository `247-App-Store`, với quyền tối thiểu **Contents: Read and write** và **Metadata: Read-only**. Tài khoản được phép duy nhất: `Vodanhhp`.

### Cấu hình một lần

**A. Tạo Cloudflare Worker trước để lấy địa chỉ callback**

1. Tạo/đăng nhập tài khoản tại <https://dash.cloudflare.com/>.
2. Trên máy tính cài Git và Node.js; mở PowerShell rồi chạy:
   ```powershell
   git clone https://github.com/Vodanhhp/247-App-Store.git
   cd 247-App-Store
   copy wrangler.toml.example wrangler.toml
   npx wrangler login
   npx wrangler kv namespace create 247-APP-STORE-SESSIONS
   ```
3. Lệnh tạo KV trả về một `id`; mở `wrangler.toml`, thay `SET_CLOUDFLARE_KV_NAMESPACE_ID` bằng ID đó.
4. Triển khai Worker lần đầu để Cloudflare cấp URL:
   ```powershell
   npx wrangler deploy
   ```
   URL có dạng `https://247-app-store-api.<account>.workers.dev`.

**B. Tạo GitHub App và nối với Worker**

5. Mở GitHub → Settings → Developer settings → **GitHub Apps** → New GitHub App.
6. Điền:
   - GitHub App name: `247 App Store Manager`
   - Homepage URL: `https://vodanhhp.github.io/247-App-Store/`
   - Callback URL: URL Worker ở bước 4, thêm `/auth/callback`.
   - Bật **Request user authorization (OAuth) during installation**.
   - Giữ bật thời hạn hết hạn của user authorization token để Worker tự làm mới phiên.
   - Webhook: không bật nếu không dùng.
7. Repository permissions:
   - **Contents: Read and write**
   - **Metadata: Read-only**
   - Không cấp quyền khác.
8. Tạo App, ghi lại **Client ID** và tạo **Client secret**. Trong mục Install App, cài App **chỉ cho repository `247-App-Store`**.
9. Mở `wrangler.toml`, thay `SET_GITHUB_OAUTH_CLIENT_ID` bằng Client ID. Đặt Client secret và triển khai lại:
   ```powershell
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler deploy
   ```
10. Sửa `assets/config.js`, thay URL mẫu bằng URL Worker ở bước 4. Commit và đẩy thay đổi lên GitHub.
11. Mở GitHub Pages → bấm **Đăng nhập bằng GitHub**. Chỉ tài khoản `Vodanhhp` được vào quản trị.
GitHub App user token có thời hạn; Worker tự làm mới bằng refresh token ở phía máy chủ. Bạn không cần sao chép hoặc nhập token. Phiên quản trị được giữ tối đa 30 ngày và có thể đăng xuất bất cứ lúc nào.

### Giới hạn tải lên hiện tại

Worker hiện giới hạn mỗi lần tải lên 95 MB để nằm dưới giới hạn request body của Cloudflare Workers Free. Để hỗ trợ file lớn (hàng trăm MB đến GB), cần chuyển phần lưu tệp sang Cloudflare R2 multipart upload. Catalog và các chức năng quản trị vẫn dùng GitHub.

Không commit Client Secret, GitHub access token, refresh token hoặc session key vào repository.

## Triển khai GitHub Pages

Repository → Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Link ngắn

Hiện tại liên kết dùng mã ngắn dạng `?a=xxxxxx` trên địa chỉ GitHub Pages. Muốn rút gọn toàn bộ URL (ví dụ tên miền riêng ngắn), cần gắn tên miền riêng sau khi chốt tên miền.

## Giới hạn thống kê

- Lượt tải APK/EXE/tệp: số liệu GitHub Releases.
- Website: chỉ có link mở website, chưa có số liệu click.
- Chưa có thống kê người tải duy nhất, địa chỉ IP hoặc thiết bị; không thu thập dữ liệu cá nhân người tải.

## Cấu trúc

- `index.html`: trang đăng nhập quản trị và trang chia sẻ riêng.
- `assets/admin.js`: dashboard, quản lý catalog và tải tệp qua Worker.
- `assets/app.js`: hiển thị trang chia sẻ.
- `assets/config.js`: địa chỉ Cloudflare Worker.
- `src/index.js`: Cloudflare Worker API.
- `wrangler.toml.example`: cấu hình mẫu cho Worker.
- `data/apps.json`: danh sách nội dung.
- `.github/workflows/pages.yml`: kiểm tra JavaScript và triển khai GitHub Pages.
