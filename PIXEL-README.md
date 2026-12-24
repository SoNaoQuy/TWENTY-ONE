# TWENTY-ONE Pixel

Bản giao diện pixel đỏ đen cho TWENTY-ONE.

## Cập nhật

1. Giải nén ZIP.
2. Tải các file bên trong thư mục lên gốc repository GitHub, cùng cấp `index.html`, `server.cjs`, `package.json`.
3. Ghi đè file trùng tên, commit lên nhánh Render đang dùng.
4. Giữ nguyên biến môi trường DATABASE_URL và ALLOWED_ORIGINS trên Render.
5. Đợi Render triển khai. Nếu dùng EdgeOne, xuất bản lại thư mục gốc chứa index.html.

## Phần hiển thị

- Bàn, nền, bài chính và Sono dùng ảnh pixel dựng sẵn.
- Tay trên bàn được vẽ qua Canvas độ phân giải thấp.
- Menu, intro, nút và màn kết quả dùng phong cách pixel. Phòng đối đầu giữ thiết kế gốc.
- Chữ nội dung giữ nét rõ để dễ đọc. Logo AI và một số biểu tượng vẫn dùng SVG với cạnh sắc.
- Âm thanh và quy tắc chơi giữ theo bản nguồn.

## Kiểm tra

Chạy `npm ci` và `npm test`. Kiểm thử tự động bao gồm luật chơi và các điểm tích hợp. Cần kiểm tra hình ảnh và FPS trên trình duyệt thật sau triển khai.

Bản này giữ con trỏ, favicon và phòng đối đầu theo thiết kế trước khi chuyển sang Pixel.
