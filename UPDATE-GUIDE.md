# TWENTY-ONE

## Cập nhật

Giải nén ZIP. Tải **các file bên trong** lên gốc repository chung trên GitHub, cùng cấp `index.html`, `server.cjs`, `party.cjs` và `package.json`. Ghi đè các file trùng tên. Đảm bảo có cả `intro.mp3` và `party.cjs`.

Render chạy từ gốc repository với `npm install` và `npm start`. Giữ `DATABASE_URL` và `ALLOWED_ORIGINS` hiện có. EdgeOne xuất bản thư mục gốc chứa `index.html`. Chờ cả hai triển khai xong, rồi tải lại trang.

## Thay đổi

- Khiên +1 giáp, Khiên đôi +2 giáp. Giáp giảm sát thương khi xét bài và hết ở ván sau.
- Hồi máu hồi 1 HP cộng toàn bộ giáp đang có, sau đó tiêu giáp, tối đa bằng HP ban đầu.
- An toàn rút lui bỏ một lá để đưa tổng vượt mức về tổng hợp lệ cao nhất nếu có thể.
- Át gian lận biến Át từ 1 thành 11 cho mọi người trong ván hiện tại.
- Có thể bỏ Sono đã chọn. Phòng thường hỗ trợ 2–4 người. Xếp hạng giữ 2 người và luật Cổ điển.
- Màn bắt đầu có con trỏ Át. Người mới mặc định dùng tiếng Anh. Hướng dẫn và tutorial đã cập nhật.
- Mở cửa xong mới phát âm thanh chia bài. Có bảng thay đổi Elo khi kết thúc trận xếp hạng.

Âm thanh intro lấy từ liên kết được cung cấp. Hãy kiểm tra quyền sử dụng và phân phối trước khi đăng công khai.

## Kiểm tra cục bộ

Chạy `npm ci` rồi `npm test`. Các bài kiểm thử dùng dữ liệu tạm cục bộ.
