# TWENTY-ONE — Cập nhật luật và điện thoại

## Luật
- Mỗi người được phát một lá ngửa mở đầu.
- Cổ điển: bài rút tiếp được chủ bài xem, đối thủ chỉ thấy mặt úp cho đến khi xét. Xếp hạng luôn dùng cổ điển.
- Chỉ còn một, đoán xem?: mọi lá rút sau đều úp với cả hai người đến khi xét bài. Chọn trong tạo phòng multiplayer.
- Tutorial dùng bộ bài xếp sẵn. Chơi bot dùng luật cổ điển.

## Cập nhật GitHub
Gói đầy đủ chứa index.html, favicon.svg, favicon.ico và máy chủ Node. Giải nén và tải các file vào gốc repository TWENTY-ONE.brain, cùng cấp package.json. Giữ nguyên biến môi trường DATABASE_URL và ALLOWED_ORIGINS trên Render. Không đưa mật khẩu hay file .env lên GitHub.

Render: Root Directory để trống nếu package.json ở gốc, Build Command npm ci, Start Command npm start. Chờ deploy thành công.

EdgeOne: tải index.html, favicon.svg và favicon.ico vào thư mục được xuất bản của Head. Nếu EdgeOne đã trỏ vào cùng repository và đúng thư mục gốc, có thể dùng cùng commit. Giữ thẻ meta t21-api trỏ đến URL Render của bạn. Tải lại trang sau khi EdgeOne triển khai.

## Điện thoại
Trang thử bật toàn màn hình và khóa ngang khi vào. Trình duyệt có thể yêu cầu một lần chạm nút toàn màn hình. Nếu không hỗ trợ khóa hướng, hãy xoay điện thoại bằng tay và bật tự động xoay.

## Kiểm tra
npm ci
npm test

Các kiểm thử dùng dữ liệu tạm cục bộ và không kết nối Neon.
