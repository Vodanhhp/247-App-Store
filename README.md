# 247 App Store

Công cụ quản trị riêng để tải lên và chia sẻ APK, EXE, ZIP, tiện ích, tài liệu hoặc địa chỉ website. Không phải cửa hàng công khai.

## Cách hoạt động
- Trang gốc là khu vực quản trị riêng; người quản trị đăng nhập bằng GitHub Personal Access Token.
- Mỗi nội dung có một liên kết riêng dạng `https://vodanhhp.github.io/247-App-Store/?a=<shareId>`.
- Người nhận liên kết không cần tài khoản; họ chỉ thấy trang tải hoặc nút mở website của đúng nội dung đó.
- Tệp được lưu trong GitHub Releases; danh mục lưu tại `data/apps.json`.
- Thống kê lượt tải tệp lấy từ GitHub Releases. Đây là tổng lượt tải asset, không phải số người dùng duy nhất và có thể cập nhật trễ.
- Website được mở trực tiếp; số lượt click website chưa được thống kê.

## Đăng nhập quản trị

Không cần Cloudflare, Worker, máy chủ trung gian hoặc GitHub App.

### Tạo token một lần
1. Đăng nhập GitHub bằng tài khoản **Vodanhhp**.
2. Mở <https://github.com/settings/personal-access-tokens/new>.
3. Tạo **Fine-grained personal access token**:
   - Token name: `247 App Store`.
   - Expiration: chọn thời hạn phù hợp.
   - Resource owner: `Vodanhhp`.
   - Repository access: **Only select repositories** → chọn `247-App-Store`.
   - Repository permissions: **Contents — Read and write**.
4. Tạo token và sao chép ngay. GitHub chỉ hiển thị đầy đủ token một lần.

### Sử dụng
1. Mở <https://vodanhhp.github.io/247-App-Store/>.
2. Dán token vào ô GitHub token và nhấn **Đăng nhập**.
3. Token chỉ được giữ trong bộ nhớ của tab hiện tại; tải lại trang hoặc đóng tab sẽ phải dán lại.
4. Nhấn **Đăng xuất** khi kết thúc.

**Bảo mật:** Không gửi token qua tin nhắn, không đưa token vào mã nguồn hoặc chụp ảnh có token. Nếu token bị lộ, thu hồi tại <https://github.com/settings/personal-access-tokens> và tạo token mới. Chỉ dùng trên máy tính cá nhân đáng tin cậy.

## Giới hạn
- GitHub Releases hỗ trợ tệp lớn hơn giới hạn 95 MB trước đây của Worker; giới hạn cụ thể theo chính sách GitHub.
- Tải tệp lớn phụ thuộc tốc độ mạng và giới hạn dịch vụ GitHub.
- Chưa có thống kê lượt click website, người tải duy nhất hoặc thiết bị.

## Triển khai GitHub Pages
Repository → Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Cấu trúc
- `index.html`: trang đăng nhập quản trị và trang chia sẻ.
- `assets/admin.js`: dashboard, quản lý danh mục, tải tệp trực tiếp lên GitHub.
- `assets/app.js`: hiển thị trang chia sẻ.
- `data/apps.json`: danh sách nội dung.
- `.github/workflows/pages.yml`: kiểm tra và triển khai GitHub Pages.

<!-- Deployment refresh: 2026-12-16 -->
