# Cập nhật TWENTY-ONE
Giải nén các file vào thư mục gốc repo và commit lên main. Render chạy npm install và npm start từ thư mục chứa package.json. EdgeOne phục vụ index.html. Giữ DATABASE_URL và ALLOWED_ORIGINS trên Render.

Máy chủ mặc định cho mỗi lượt 60 giây. Rút, dừng hoặc dùng Sono không đặt lại đồng hồ. Người chơi cần chuyển lượt trước khi hết giờ. Cảnh báo xuất hiện trong 15 giây cuối. Hết giờ được tính thua cả trận, cập nhật Elo nếu là phòng xếp hạng. Mất kết nối vẫn được xử lý theo cơ chế riêng.

Có thể chạy npm test để kiểm tra. TURN_TIMEOUT_MS và DISCONNECT_TIMEOUT_MS chỉ cần đặt nếu muốn thay đổi thời hạn mặc định. Phòng chơi hiện lưu trong bộ nhớ của một tiến trình Render.
