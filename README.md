# 247 App Store

Website chia sẻ ứng dụng và tiện ích của 247. Người tải không cần đăng nhập.

## Tính năng
- Danh mục ứng dụng, tìm kiếm và lọc Android / Windows / Tiện ích.
- Quản trị xác thực tài khoản GitHub chủ sở hữu `Vodanhhp`.
- Thêm, sửa, xóa ứng dụng; tải APK / EXE / ZIP lên GitHub Releases.
- Hiển thị tổng lượt tải theo số liệu download_count do GitHub cung cấp.
- Tệp phát hành không nằm trong Git repository.

## Quản trị
1. Tạo GitHub Fine-grained Personal Access Token tại GitHub → Settings → Developer settings → Personal access tokens.
2. Chỉ cấp quyền repository `247-App-Store`, **Contents: Read and write**, **Metadata: Read-only**.
3. Mở website → Quản trị → dán token. Trang kiểm tra tài khoản phải là `Vodanhhp`.
4. Token chỉ tồn tại trong bộ nhớ khi trang đang mở; không lưu localStorage và không commit vào repository. Đóng trang hoặc đăng xuất sẽ xóa token khỏi phiên quản trị.

## GitHub Pages
Trong repository vào Settings → Pages → Build and deployment → Source chọn **GitHub Actions**. Đây là thiết lập một lần cần quyền quản trị repository.

## Thống kê
Số lượt tải là download_count của GitHub Releases, không phải số lượt nhấn hoặc số người tải duy nhất; số liệu có thể cập nhật trễ.

## Cấu trúc
- `index.html`: trang chủ và giao diện quản trị
- `assets/style.css`: giao diện responsive
- `assets/app.js`: danh mục công khai và thống kê
- `assets/admin.js`: công cụ quản trị GitHub
- `data/apps.json`: dữ liệu ứng dụng
- `.github/workflows/pages.yml`: tự động triển khai
