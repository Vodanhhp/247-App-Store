# 247 App Store

Website tĩnh giới thiệu và chia sẻ ứng dụng của 247.

## Cấu trúc
- `index.html`: trang chủ
- `assets/style.css`: giao diện responsive
- `assets/app.js`: tìm kiếm, lọc và hiển thị danh sách
- `data/apps.json`: dữ liệu ứng dụng

## Thêm ứng dụng
Thêm đối tượng vào mảng `data/apps.json`:

```json
[
  {
    "name": "Tên ứng dụng",
    "platform": "Android",
    "version": "1.0.0",
    "description": "Mô tả ngắn.",
    "updated": "15/12/2026",
    "icon": "A",
    "downloadUrl": "https://example.com/file.apk"
  }
]
```

## Bật GitHub Pages
Repository → Settings → Pages → Build and deployment → Deploy from a branch → chọn branch `main`, folder `/(root)` → Save.

## Trạng thái
Bản đầu tiên là website catalog tĩnh. Khu quản trị upload GitHub Releases, bảo vệ quyền quản trị và thống kê lượt tải sẽ được triển khai ở giai đoạn tiếp theo. Không đưa GitHub Personal Access Token vào JavaScript phía trình duyệt.