# TWENTY-ONE Brain — Neon
## Triển khai
1. Trên Render, đặt Environment `DATABASE_URL` bằng connection string PostgreSQL từ nút Connect của Neon. Giữ nguyên `ALLOWED_ORIGINS` đang dùng.
2. Cập nhật các file trong gói này vào gốc repository Brain (cùng cấp package.json). Không tải node_modules hay file .env lên GitHub. Không đưa chuỗi kết nối lên GitHub.
3. Render dùng Build Command `npm ci`, Start Command `npm start`. Nếu repository Brain có file ở gốc, để Root Directory trống. Giữ một instance duy nhất.
4. Logs cần có thông báo `Neon/PostgreSQL: kết nối thành công.` trước khi server chạy. Đăng ký tài khoản thử, kiểm tra bảng `twenty_one_accounts` trong Neon.
5. Head hiện tại có thể giữ nguyên nếu URL API không đổi.

## Dữ liệu cũ
Bản này không thể tự khôi phục JSON đã mất trên Render. Nếu có bản sao accounts.json, hãy nhập trước khi mở game cho người chơi. Dừng Brain trong lúc nhập. Cài npm ci trên máy tin cậy, đặt DATABASE_URL trong môi trường của máy đó, rồi chạy `node migrate.cjs /duong/dan/accounts.json`. Công cụ từ chối ghi đè nếu Neon đã có tài khoản hoặc phiên. Khởi động lại Brain sau khi nhập. Giữ bản sao JSON ở nơi riêng tư vì chứa thông tin nhạy cảm.

## Phạm vi
Tài khoản, phiên và Elo được lưu trong một bản ghi JSONB. Thiết kế dành cho một tiến trình Brain duy nhất và quy mô nhỏ. Phòng chơi vẫn nằm trong RAM và mất khi khởi động lại. Nếu không đặt DATABASE_URL khi chạy cục bộ, Brain dùng JSON. Trên Render bắt buộc có DATABASE_URL. Chạy `npm test` để kiểm tra chế độ JSON cục bộ.
