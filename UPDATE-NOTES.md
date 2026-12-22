# Cập nhật TWENTY-ONE
Giải nén, upload tất cả file bên trong vào gốc SoNaoQuy/TWENTY-ONE.brain trên GitHub, commit nhánh main. Đây là cách dành cho cấu hình EdgeOne và Render cùng dùng gốc repo. Giữ Root Directory trên Render để trống. Nếu EdgeOne phục vụ thư mục khác, chép thêm index.html vào thư mục đó.

Giữ DATABASE_URL và ALLOWED_ORIGINS trên Render. Không tải .env hay node_modules lên GitHub. Chỉ chạy một instance Brain. Kiểm tra Logs có Neon/PostgreSQL: kết nối thành công.

OWNER được gắn một lần cho tài khoản SoNaoQuy đã tồn tại khi nâng cấp. Nếu chưa có, quản trị viên có thể đặt OWNER_ACCOUNT_ID trên Render bằng UUID của tài khoản cần gắn nhãn. Đây là nhãn hiển thị, chưa cấp quyền quản trị.

Xếp hạng chặn hai tài khoản cùng IP, giới hạn một tài khoản/IP trong 24 giờ và tối đa 3 lần bắt đầu trận giữa cùng hai tài khoản trong 24 giờ. Mạng dùng chung có thể bị chặn. IP được HMAC trước khi lưu. Render cần chuyển đúng IP qua X-Forwarded-For; kiểm tra thực tế sau triển khai. Có thể đặt RANK_IP_SECRET bằng chuỗi ngẫu nhiên dài và giữ ổn định, mặc định dùng DATABASE_URL làm khóa HMAC. Người dùng đổi mạng vẫn có thể vượt giới hạn.
