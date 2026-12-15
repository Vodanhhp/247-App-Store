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
